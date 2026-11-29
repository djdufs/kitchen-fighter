import {
  ALL_INGREDIENTS,
  DISHES,
  DISH_BY_ID,
  ITEMS,
  ITEM_BY_ID,
  ROUNDS_PER_DISH,
  SETS_PER_GAME,
  ingredientValue,
  isSeasoningIngredient,
  type IngredientName,
  type ItemKind,
} from '../data/gameData'
import type {
  GameState,
  IngredientInstance,
  ItemInstance,
  LogEntry,
  PlayerState,
  ScoreResult,
  ScoreRow,
  TrayEntry,
} from './types'
import { AI_PROFILES, choiceFor, initBeliefs, observeMaterial, pickQuip } from './ai'
import type { Beliefs } from './ai'

export type Controller = 'local' | 'remote' | 'ai'

export interface SeatConfig {
  name: string
  title: string
  avatar: string
  controller: Controller
  /** 원격 플레이어의 클라이언트 식별자(권한 확인용) */
  clientId?: string
}

export const DEFAULT_SEATS: SeatConfig[] = [
  { name: '나', title: '도전자 셰프', avatar: 'ultimate-recipe', controller: 'local' },
  { name: '묘한 셰프', title: '고양이 요리사', avatar: 'msg-bomb', controller: 'ai' },
  { name: '냉철 셰프', title: '원칙주의 조리장', avatar: 'coffee-break', controller: 'ai' },
  { name: '덤벙 셰프', title: '동네 소문난 요리사', avatar: 'market-research', controller: 'ai' },
]

export const BOT_PRESETS: Omit<SeatConfig, 'controller'>[] = [
  { name: '묘한 셰프', title: '고양이 요리사', avatar: 'msg-bomb' },
  { name: '냉철 셰프', title: '원칙주의 조리장', avatar: 'coffee-break' },
  { name: '덤벙 셰프', title: '동네 소문난 요리사', avatar: 'market-research' },
  { name: '호랑 조리사', title: '심사위원 출신', avatar: 'food-critic' },
]

export const HUMAN_AVATARS = ['ultimate-recipe', 'msg-bomb', 'coffee-break', 'market-research', 'food-critic']

export interface EngineOptions {
  seed?: number
  /** 1 = 실제 속도, 0 = 즉시(테스트용) */
  speed?: number
  seats?: SeatConfig[]
  /** 4인전 / 5인전 */
  playerCount?: number
  localPlayerId?: number
  /** 검증/관전용: 로컬 좌석도 자동으로 플레이 */
  autoLocal?: boolean
}

/** 결정론적 난수 (테스트 재현용) */
function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export class GameEngine {
  state: GameState
  readonly seats: SeatConfig[]
  readonly playerCount: number
  readonly localPlayerId: number
  private listeners = new Set<() => void>()
  private timers = new Set<ReturnType<typeof setTimeout>>()
  private uidSeq = 1
  private logSeq = 1
  private rng: () => number
  private speed: number
  private autoLocal: boolean
  private ingredientDeck: IngredientInstance[] = []
  private itemDeck: ItemInstance[] = []
  private itemDiscard: ItemInstance[] = []
  private beliefs: Beliefs = {}
  private introTimer: ReturnType<typeof setInterval> | null = null
  private afkTimer: ReturnType<typeof setTimeout> | null = null
  /** 커피의 여유: 교환 상대의 선택 대기 타이머 */
  private tradeTimer: ReturnType<typeof setTimeout> | null = null
  private disposed = false
  private versionCounter = 0
  private snapVersion = -1
  private snap: GameState
  private aiPeeked: IngredientName | null = null

  constructor(opts: EngineOptions = {}) {
    this.rng = mulberry32(opts.seed ?? Math.floor(Math.random() * 1e9))
    this.speed = opts.speed ?? 1
    this.autoLocal = opts.autoLocal ?? false
    this.localPlayerId = opts.localPlayerId ?? 0
    const requested = Math.max(4, Math.min(5, opts.playerCount ?? opts.seats?.length ?? 4))
    this.playerCount = requested
    this.seats = (opts.seats ?? DEFAULT_SEATS).slice(0, requested)
    let botIdx = 0
    while (this.seats.length < requested) {
      const preset = BOT_PRESETS[(this.seats.length - 1 + botIdx) % BOT_PRESETS.length]
      this.seats.push({ ...preset, controller: 'ai' })
      botIdx += 1
    }
    this.state = this.freshState()
    this.snap = this.state
  }

  /* ---------------------------------------------------------------- */
  /* 구독 / 상태                                                       */
  /* ---------------------------------------------------------------- */

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  getSnapshot = () => {
    if (this.snapVersion !== this.versionCounter) {
      this.snap = { ...this.state, version: this.versionCounter }
      this.snapVersion = this.versionCounter
    }
    return this.snap
  }

  private touch() {
    if (this.disposed) return
    this.versionCounter += 1
    this.state.version = this.versionCounter
    this.listeners.forEach((l) => l())
  }

  private after(ms: number, fn: () => void) {
    const delay = this.speed === 0 ? 0 : Math.round(ms * this.speed)
    const t = setTimeout(() => {
      this.timers.delete(t)
      if (this.disposed) return
      fn()
    }, delay)
    this.timers.add(t)
    return t
  }

  private clearAfk() {
    if (this.afkTimer) {
      clearTimeout(this.afkTimer)
      this.afkTimer = null
    }
  }

  private clearTrade() {
    if (this.tradeTimer) {
      clearTimeout(this.tradeTimer)
      this.tradeTimer = null
    }
  }

  dispose() {
    this.disposed = true
    this.clearAfk()
    this.clearTrade()
    this.timers.forEach((t) => clearTimeout(t))
    this.timers.clear()
    if (this.introTimer) clearInterval(this.introTimer)
    this.listeners.clear()
  }

  /* ---------------------------------------------------------------- */
  /* 초기화                                                            */
  /* ---------------------------------------------------------------- */

  private freshState(): GameState {
    return {
      version: 0,
      stage: 'title',
      setIndex: 0,
      roundIndex: 0,
      players: this.makePlayers(),
      centerRow: [],
      dice: { d8: 1, d6: 1, rolling: false },
      turnPlayerId: null,
      turnOrder: [],
      turnIdx: 0,
      turnStage: 'item',
      pending: null,
      log: [],
      ingredientDeckCount: 0,
      itemDeckCount: 0,
      usedDishes: [],
      revealSeconds: 0,
      dishesRevealed: false,
      peek: null,
      scoring: null,
      setWinners: [],
      roundSummary: null,
      finalRanking: null,
      autoAdvanceAt: null,
      turnCount: 0,
      myPlayerId: this.localPlayerId,
      known: {},
      introConfirmed: [],
      waitingFor: null,
    }
  }

  private makePlayers(): PlayerState[] {
    return this.seats.map((seat, i) => ({
      id: i,
      name: seat.name,
      title: seat.title,
      isHuman: seat.controller !== 'ai',
      controller: seat.controller,
      avatar: seat.avatar,
      tray: [],
      hand: [],
      handCount: 0,
      dishId: null,
      dishKnownByHuman: false,
      tokens: 0,
      msgPlus: 0,
      skipNextTurn: false,
      speech: null,
      setScore: null,
      totalScoreSum: 0,
    }))
  }

  /* ---------------------------------------------------------------- */
  /* 유틸                                                              */
  /* ---------------------------------------------------------------- */

  private nextUid() {
    return this.uidSeq++
  }

  private random = () => this.rng()

  private shuffle<T>(arr: T[]): T[] {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(this.random() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  private log(text: string, tone: LogEntry['tone'] = 'info') {
    const roundLabel = `S${this.state.setIndex + 1}·R${this.state.roundIndex + 1}`
    const entry: LogEntry = { id: this.logSeq++, text, tone, round: roundLabel }
    this.state.log = [...this.state.log.slice(-159), entry]
  }

  private player(id: number) {
    return this.state.players[id]
  }

  private say(id: number, text: string) {
    const p = this.player(id)
    p.speech = { text, at: Date.now() }
    this.after(4200, () => {
      const cur = this.player(id)
      if (cur.speech && cur.speech.text === text) {
        cur.speech = null
        this.touch()
      }
    })
  }

  private buildIngredientDeck() {
    const deck: IngredientInstance[] = []
    for (const def of ALL_INGREDIENTS) {
      for (let i = 0; i < def.count; i++) deck.push({ uid: this.nextUid(), name: def.name })
    }
    this.ingredientDeck = this.shuffle(deck)
  }

  private buildItemDeck() {
    const deck: ItemInstance[] = []
    for (const def of ITEMS) {
      for (let i = 0; i < def.count; i++) deck.push({ uid: this.nextUid(), kind: def.id })
    }
    this.itemDeck = this.shuffle(deck)
  }

  private drawIngredients(n: number): IngredientInstance[] {
    const out: IngredientInstance[] = []
    for (let i = 0; i < n; i++) {
      if (this.ingredientDeck.length === 0) break
      out.push(this.ingredientDeck.pop()!)
    }
    return out
  }

  private drawItems(n: number): ItemInstance[] {
    const out: ItemInstance[] = []
    for (let i = 0; i < n; i++) {
      if (this.itemDeck.length === 0) {
        if (this.itemDiscard.length === 0) break
        this.itemDeck = this.shuffle([...this.itemDiscard])
        this.itemDiscard = []
      }
      out.push(this.itemDeck.pop()!)
    }
    return out
  }

  private discardItem(item: ItemInstance) {
    this.itemDiscard.push(item)
  }

  private syncDeckCounts() {
    this.state.ingredientDeckCount = this.ingredientDeck.length
    this.state.itemDeckCount = this.itemDeck.length
    this.state.players.forEach((p) => (p.handCount = p.hand.length))
  }

  private markKnown(viewerId: number, targetId: number) {
    const key = String(viewerId)
    const list = new Set(this.state.known[key] ?? [])
    list.add(targetId)
    this.state.known[key] = [...list]
  }

  /* ---------------------------------------------------------------- */
  /* 게임 시작                                                         */
  /* ---------------------------------------------------------------- */

  startGame() {
    this.state = this.freshState()
    this.state.players = this.makePlayers()
    this.state.usedDishes = []
    this.uidSeq = 1
    this.logSeq = 1
    this.versionCounter += 1
    this.beginSet()
  }

  private beginSet() {
    const st = this.state
    st.roundIndex = 0
    st.scoring = null
    st.setWinners = []
    st.roundSummary = null
    st.turnPlayerId = null
    st.pending = null
    st.centerRow = []
    st.dice = { d8: 1, d6: 1, rolling: false }
    st.known = {}
    st.introConfirmed = []
    st.waitingFor = null

    const pool = DISHES.filter((d) => !st.usedDishes.includes(d.id))
    const picked = this.shuffle(pool).slice(0, this.playerCount)
    st.usedDishes = [...st.usedDishes, ...picked.map((d) => d.id)]
    st.players = st.players.map((p, i) => ({
      ...p,
      tray: [],
      hand: [],
      handCount: 0,
      dishId: picked[i]?.id ?? null,
      dishKnownByHuman: p.isHuman,
      msgPlus: 0,
      skipNextTurn: false,
      speech: null,
      setScore: null,
    }))
    st.players.forEach((p) => this.markKnown(p.id, p.id))

    this.buildIngredientDeck()
    this.buildItemDeck()
    this.itemDiscard = []
    this.syncDeckCounts()
    this.beliefs = initBeliefs(st.players, this.rng)

    st.stage = 'set-intro'
    st.dishesRevealed = true
    st.revealSeconds = 10
    this.log(`세트 ${st.setIndex + 1} 시작 — 요리 4장이 10초 동안 공개됩니다. 상대 요리를 외워두세요!`, 'score')
    this.touch()

    if (this.introTimer) clearInterval(this.introTimer)
    if (this.speed === 0) {
      this.finishIntro()
      return
    }
    this.introTimer = setInterval(() => {
      if (this.disposed) return
      if (this.state.stage !== 'set-intro') {
        if (this.introTimer) clearInterval(this.introTimer)
        return
      }
      this.state.revealSeconds -= 1
      this.touch()
      if (this.state.revealSeconds <= 0) {
        if (this.introTimer) clearInterval(this.introTimer)
        this.finishIntro()
      }
    }, 1000)
  }

  /** 요리 공개 확인 (사람 좌석 전원 확인 시 종료) */
  confirmDishes(playerId: number) {
    const st = this.state
    if (st.stage !== 'set-intro') return
    if (!st.introConfirmed.includes(playerId)) {
      st.introConfirmed = [...st.introConfirmed, playerId]
    }
    const humans = st.players.filter((p) => p.controller !== 'ai').map((p) => p.id)
    const allConfirmed = humans.every((id) => st.introConfirmed.includes(id))
    this.touch()
    if (allConfirmed) this.finishIntro()
  }

  private finishIntro() {
    if (this.introTimer) clearInterval(this.introTimer)
    this.state.dishesRevealed = false
    this.state.revealSeconds = 0
    this.log('상대 요리가 모두 뒤집혔습니다. 내 요리는 계속 앞면으로 확인할 수 있어요.', 'info')
    this.touch()
    this.after(900, () => this.startRound())
  }

  /* ---------------------------------------------------------------- */
  /* 라운드 설정                                                       */
  /* ---------------------------------------------------------------- */

  private startRound() {
    const st = this.state
    st.stage = 'round-roll'
    st.roundSummary = null
    st.turnPlayerId = null
    st.pending = null
    st.dice = { d8: 1 + Math.floor(this.random() * 8), d6: 1 + Math.floor(this.random() * 6), rolling: true }
    this.log(`라운드 ${st.roundIndex + 1} — 주사위를 굴립니다.`, 'info')
    this.touch()

    this.after(1100, () => {
      const st2 = this.state
      const d8 = 1 + Math.floor(this.random() * 8)
      const d6 = 1 + Math.floor(this.random() * 6)
      st2.dice = { d8, d6, rolling: false }
      this.log(`D8: ${d8} · D6: ${d6} → 오늘의 식재료 ${d8 + this.playerCount}장 / 아이템 ${d6}장씩`, 'info')
      this.revealIngredients(d8 + this.playerCount, d6)
    })
  }

  private revealIngredients(count: number, itemCount: number) {
    const st = this.state
    const drawn = this.drawIngredients(count)
    st.centerRow = drawn.map((c) => ({ uid: c.uid, name: c.name, faceUp: true, seenByHuman: false }))
    st.stage = 'round-reveal'
    this.syncDeckCounts()
    this.log(`오늘의 식재료 ${drawn.length}장이 공개되었습니다.`, 'info')
    this.touch()

    this.after(2300, () => {
      const st2 = this.state
      const shuffled = this.shuffle(st2.centerRow)
      st2.centerRow = shuffled.map((c) => ({ ...c, faceUp: false, seenByHuman: false }))
      let short = false
      st2.players = st2.players.map((p) => {
        const items = this.drawItems(itemCount)
        if (items.length < itemCount) short = true
        return { ...p, hand: [...p.hand, ...items], handCount: p.hand.length + items.length }
      })
      if (short) this.log('아이템 더미가 부족해 일부만 지급되었습니다. (라운드 종료 시 회수·재셔플)', 'info')
      this.syncDeckCounts()
      st2.stage = 'round-shuffle'
      this.log(`식재료를 다시 섞어 뒷면으로 배치하고, 각자 아이템 ${itemCount}장을 받았습니다.`, 'info')
      this.touch()

      // AI 기억 망각
      Object.keys(this.beliefs).forEach((k) => {
        const id = Number(k)
        const forget = AI_PROFILES[id]?.forget ?? 0.1
        forgetBeliefs(this.beliefs, id, forget)
      })

      this.after(700, () => {
        const st3 = this.state
        const start = Math.floor(this.random() * this.playerCount)
        st3.turnOrder = Array.from({ length: this.playerCount }, (_, i) => (start + i) % this.playerCount)
        st3.turnIdx = 0
        st3.stage = 'turn'
        this.log(`시작 플레이어: ${this.player(start).name} (시계 방향 진행)`, 'info')
        this.beginTurn()
      })
    })
  }

  /* ---------------------------------------------------------------- */
  /* 턴                                                                */
  /* ---------------------------------------------------------------- */

  private beginTurn() {
    this.clearAfk()
    const st = this.state
    if (st.stage !== 'turn') return
    if (st.centerRow.length === 0) {
      this.endRound()
      return
    }
    const id = st.turnOrder[st.turnIdx % st.turnOrder.length]
    const p = this.player(id)
    st.turnPlayerId = id
    st.turnStage = 'item'
    st.pending = null
    st.waitingFor = null
    st.turnCount += 1
    this.touch()

    if (p.skipNextTurn) {
      p.skipNextTurn = false
      this.log(`🚨 ${p.name}: 긴급위생검사 적발로 이번 턴을 쉽니다.`, 'bad')
      if (p.controller === 'ai') this.say(id, '으악, 위생검사라니… 한 턴은 쉬어야겠네.')
      this.touch()
      this.after(1500, () => this.endTurn())
      return
    }

    if (p.controller === 'ai') {
      this.after(1000, () => this.aiTurn(id))
      return
    }
    if (p.controller === 'local') {
      if (this.autoLocal) this.after(30, () => this.autoPlayFor(id))
      return
    }
    // 원격 플레이어: 응답 대기 (45초 무응답 시 자동 진행)
    st.waitingFor = id
    this.touch()
    this.afkTimer = setTimeout(
      () => {
        if (this.state.turnPlayerId === id && this.state.stage === 'turn') {
          this.log(`⏳ ${this.player(id).name} 응답이 없어 자동으로 진행합니다.`, 'info')
          this.autoPlayFor(id)
        }
      },
      this.speed === 0 ? 80 : 45000,
    )
  }

  private endTurn() {
    this.clearAfk()
    const st = this.state
    st.turnPlayerId = null
    st.pending = null
    if (st.centerRow.length === 0) {
      this.endRound()
      return
    }
    st.turnIdx += 1
    this.beginTurn()
  }

  /* ----- 플레이어 액션 (로컬/원격 공통) --------------------------- */

  private canAct(playerId: number): boolean {
    const st = this.state
    return (
      st.stage === 'turn' &&
      st.turnPlayerId === playerId &&
      st.turnStage === 'item' &&
      this.player(playerId).controller !== 'ai'
    )
  }

  actTake(playerId: number) {
    if (!this.canAct(playerId) || this.state.pending) return
    this.clearAfk()
    this.placeCard(playerId, true)
  }

  actGive(playerId: number, targetId: number) {
    if (!this.canAct(playerId) || this.state.pending) return
    if (targetId === playerId || !this.player(targetId)) return
    this.clearAfk()
    this.placeCard(targetId, false)
  }

  private placeCard(targetId: number, taken: boolean) {
    const st = this.state
    const card = st.centerRow[0]
    if (!card) return
    const actorId = st.turnPlayerId
    st.centerRow = st.centerRow.slice(1)
    const entry: TrayEntry = { uid: card.uid, name: card.name, attached: [] }
    const target = this.player(targetId)
    target.tray = [...target.tray, entry]
    st.centerRow.forEach((c) => (c.faceUp = false))

    const value = target.dishId ? ingredientValue(DISH_BY_ID[target.dishId], card.name) : 0
    const fit = value > 0 ? '궁합에 맞는' : value < 0 ? '궁합에 나쁜' : '궁합에 없는'
    if (taken) {
      this.log(`🍽 ${target.name} → ${card.name} 가져감 (${fit} 재료)`, value > 0 ? 'good' : value < 0 ? 'bad' : 'info')
    } else {
      const actorName = actorId !== null ? this.player(actorId).name : ''
      this.log(`🎁 ${actorName} → ${target.name}에게 ${card.name} 전달 (${fit} 재료)`, 'info')
    }

    Object.keys(this.beliefs).forEach((k) => {
      const aiId = Number(k)
      if (aiId === targetId) return
      this.beliefs[aiId][targetId] = observeMaterial(this.beliefs[aiId][targetId], card.name)
    })

    st.turnStage = 'resolved'
    st.waitingFor = null
    this.touch()
    this.after(600, () => this.endTurn())
  }

  actUseItem(playerId: number, handUid: number) {
    if (!this.canAct(playerId) || this.state.pending) return
    const p = this.player(playerId)
    const item = p.hand.find((i) => i.uid === handUid)
    if (!item) return
    this.clearAfk()
    this.beginItem(playerId, item)
  }

  private beginItem(playerId: number, item: ItemInstance) {
    const st = this.state
    const kind = item.kind
    const me = this.player(playerId)
    switch (kind) {
      case 'msg-plus': {
        this.consumeItem(playerId, item)
        me.msgPlus += 1
        this.log(`✨ ${me.name} → MSG 추가 사용 (심사 +3점)`, 'item')
        this.resetAfk(playerId)
        this.touch()
        return
      }
      case 'order-error': {
        this.consumeItem(playerId, item)
        this.orderError(playerId)
        this.resetAfk(playerId)
        return
      }
      case 'ultimate-recipe': {
        if (me.tray.length === 0) {
          this.log('궁극의 레시피: 급식판에 재료가 없습니다.', 'bad')
          return
        }
        st.pending = { kind, step: 'own-material', actorId: playerId, targetId: null, ownUid: null }
        this.touch()
        return
      }
      case 'tasting-spoon': {
        if (st.centerRow.length === 0) {
          this.log('맛보기 스푼: 확인할 카드가 없습니다.', 'bad')
          return
        }
        st.pending = { kind, step: 'row-card', actorId: playerId, targetId: null, ownUid: null }
        this.touch()
        return
      }
      case 'market-research':
      case 'expired-dispose': {
        if (st.players.every((p) => p.id === playerId || p.tray.length === 0)) {
          this.log(`${ITEM_BY_ID[kind].name}: 재료를 가진 상대가 없습니다.`, 'bad')
          return
        }
        st.pending = { kind, step: 'target', actorId: playerId, targetId: null, ownUid: null }
        this.touch()
        return
      }
      case 'msg-bomb': {
        const hasSeasoning = st.players.some(
          (p) => p.id !== playerId && p.tray.some((t) => isSeasoningIngredient(t.name)),
        )
        if (!hasSeasoning) {
          this.log('MSG 폭발: 상대 급식판에 조미료 재료가 없습니다.', 'bad')
          return
        }
        st.pending = { kind, step: 'target', actorId: playerId, targetId: null, ownUid: null }
        this.touch()
        return
      }
      case 'coffee-break': {
        const hasTarget = st.players.some((p) => p.id !== playerId && p.tray.length > 0)
        if (me.tray.length === 0 || !hasTarget) {
          this.log('커피의 여유: 교환할 재료가 부족합니다.', 'bad')
          return
        }
        st.pending = { kind, step: 'target', actorId: playerId, targetId: null, ownUid: null }
        this.touch()
        return
      }
      default: {
        st.pending = { kind, step: 'target', actorId: playerId, targetId: null, ownUid: null }
        this.touch()
      }
    }
  }

  actCancel(playerId: number) {
    const pending = this.state.pending
    if (!pending || pending.actorId !== playerId) return
    // 커피의 여유: 상대의 선택을 기다리는 중에는 취소 불가 (타임아웃 시 자동 교환)
    if (pending.step === 'target-give') return
    this.state.pending = null
    this.resetAfk(playerId)
    this.touch()
  }

  actPickTarget(playerId: number, targetId: number) {
    const st = this.state
    const pending = st.pending
    if (!pending || pending.step !== 'target' || pending.actorId !== playerId) return
    const target = this.player(targetId)
    if (!target || target.id === playerId) return
    const item = this.player(playerId).hand.find((i) => i.kind === pending.kind)
    if (!item) {
      st.pending = null
      this.touch()
      return
    }
    switch (pending.kind) {
      case 'msg-bomb': {
        // 상대 급식판의 조미료 카드를 골라 폭발시킨다 (2단계: 상대 → 조미료 카드)
        if (!target.tray.some((t) => isSeasoningIngredient(t.name))) return
        st.pending = { ...pending, targetId, step: 'target-material' }
        break
      }
      case 'food-critic': {
        this.consumeItem(playerId, item)
        this.applyFoodCritic(playerId, targetId)
        st.pending = null
        break
      }
      case 'hygiene-inspection': {
        this.consumeItem(playerId, item)
        this.applyHygiene(playerId, targetId)
        st.pending = null
        break
      }
      case 'expired-dispose': {
        if (target.tray.length === 0) return
        this.consumeItem(playerId, item)
        this.applyDispose(playerId, targetId)
        st.pending = null
        break
      }
      case 'market-research': {
        if (target.tray.length === 0) return
        st.pending = { ...pending, targetId, step: 'target-material' }
        break
      }
      case 'coffee-break': {
        if (target.tray.length === 0) return
        st.pending = { ...pending, targetId, step: 'own-material' }
        break
      }
      default:
        st.pending = null
    }
    this.resetAfk(playerId)
    this.touch()
  }

  actPickOwnMaterial(playerId: number, uid: number) {
    const st = this.state
    const pending = st.pending
    if (!pending || pending.actorId !== playerId) return
    const me = this.player(playerId)
    const item = me.hand.find((i) => i.kind === pending.kind)
    if (!item) {
      st.pending = null
      this.touch()
      return
    }
    if (pending.kind === 'ultimate-recipe' && pending.step === 'own-material') {
      const entry = me.tray.find((t) => t.uid === uid)
      if (!entry) return
      this.consumeItem(playerId, item)
      this.applyUltimate(playerId, uid)
      st.pending = null
    } else if (pending.kind === 'coffee-break' && pending.step === 'own-material') {
      if (!me.tray.some((t) => t.uid === uid) || pending.targetId === null) return
      // 아이템 사용자가 낼 재료를 고르면 아이템을 소모하고 상대의 선택을 기다린다
      this.consumeItem(playerId, item)
      const target = this.player(pending.targetId)
      st.pending = { ...pending, ownUid: uid, step: 'target-give' }
      if (target.controller === 'ai') {
        this.resolveTrade(target.id)
      } else {
        this.beginTradeWait(target.id)
        this.touch()
      }
    }
    this.resetAfk(playerId)
    this.touch()
  }

  actPickTargetMaterial(playerId: number, uid: number) {
    const st = this.state
    const pending = st.pending
    if (!pending || pending.actorId !== playerId || pending.targetId === null) return
    const me = this.player(playerId)
    const item = me.hand.find((i) => i.kind === pending.kind)
    if (!item) {
      st.pending = null
      this.touch()
      return
    }
    const target = this.player(pending.targetId)
    const chosen = target.tray.find((t) => t.uid === uid)
    if (!chosen) return
    if (pending.kind === 'msg-bomb') {
      if (!isSeasoningIngredient(chosen.name) || chosen.attached.includes('msg-bomb')) return
      this.consumeItem(playerId, item)
      this.applyMsgBomb(playerId, target.id, uid)
      st.pending = null
    } else if (pending.kind === 'market-research') {
      this.consumeItem(playerId, item)
      this.applySteal(playerId, target.id, uid)
      st.pending = null
    }
    this.resetAfk(playerId)
    this.touch()
  }

  /** 커피의 여유: 교환 상대가 자기 급식판에서 낼 재료 1장을 제출 */
  actTradeGive(playerId: number, uid: number) {
    const pending = this.state.pending
    if (!pending || pending.kind !== 'coffee-break' || pending.step !== 'target-give') return
    if (pending.targetId !== playerId || pending.ownUid === null) return
    const target = this.player(playerId)
    if (!target.tray.some((t) => t.uid === uid)) return
    this.resolveTrade(playerId, uid)
  }

  /** 교환을 확정한다: targetUid가 없으면 상대에게 가장 불리한 재료를 자동 선택 */
  private resolveTrade(targetId: number, targetUid?: number) {
    const pending = this.state.pending
    if (!pending || pending.kind !== 'coffee-break' || pending.step !== 'target-give') return
    if (pending.targetId !== targetId || pending.ownUid === null) return
    const chosen = targetUid !== undefined ? this.player(targetId).tray.find((t) => t.uid === targetUid) : this.worstCard(targetId)
    if (!chosen) {
      this.state.pending = null
      this.clearTrade()
      this.touch()
      return
    }
    this.applySwap(pending.actorId, targetId, pending.ownUid, chosen.uid)
    this.state.pending = null
    this.clearTrade()
    this.touch()
    this.continueAfterTrade(pending.actorId)
  }

  private beginTradeWait(targetId: number) {
    this.clearTrade()
    this.tradeTimer = setTimeout(
      () => {
        this.tradeTimer = null
        if (this.disposed) return
        const pending = this.state.pending
        if (!pending || pending.kind !== 'coffee-break' || pending.step !== 'target-give') return
        if (pending.targetId !== targetId) return
        this.log(`⏳ ${this.player(targetId).name}의 교환 선택이 없어 자동으로 재료를 고릅니다.`, 'info')
        this.resolveTrade(targetId)
      },
      this.speed === 0 ? 80 : 45000,
    )
  }

  /** 그 플레이어의 요리에 가장 불리한(점수가 낮은) 재료 1장 */
  private worstCard(playerId: number): TrayEntry | null {
    const p = this.player(playerId)
    if (p.tray.length === 0) return null
    if (!p.dishId) return p.tray[0]
    const dish = DISH_BY_ID[p.dishId]
    return [...p.tray].sort((a, b) => ingredientValue(dish, a.name) - ingredientValue(dish, b.name))[0]
  }

  /** 교환이 끝난 뒤 원래 사용자의 턴(아이템 사용 단계)으로 복귀 */
  private continueAfterTrade(actorId: number) {
    if (this.state.stage !== 'turn' || this.state.turnPlayerId !== actorId) return
    const actor = this.player(actorId)
    if (actor.controller === 'ai') {
      this.after(700, () => this.aiTurn(actorId))
      return
    }
    if (actor.controller === 'remote') this.resetAfk(actorId)
    else this.touch()
  }

  actPickRowCard(playerId: number, uid: number) {
    const st = this.state
    const pending = st.pending
    if (!pending || pending.actorId !== playerId || pending.kind !== 'tasting-spoon') return
    const item = this.player(playerId).hand.find((i) => i.kind === 'tasting-spoon')
    if (!item) return
    const card = st.centerRow.find((c) => c.uid === uid)
    if (!card) return
    this.consumeItem(playerId, item)
    // 보드 위 카드는 뒷면을 유지하고, peek 모달로만 본인에게 보여준다
    st.peek = { playerId, dishId: '', kind: 'card', label: card.name }
    this.log(`🥄 ${this.player(playerId).name} → 맛보기 스푼으로 중앙 재료 1장을 확인했습니다.`, 'item')
    st.pending = null
    this.resetAfk(playerId)
    this.touch()
    this.after(2600, () => {
      if (this.state.peek && this.state.peek.playerId === playerId) {
        this.state.peek = null
        this.touch()
      }
    })
  }

  closePeek(playerId: number) {
    const peek = this.state.peek
    if (!peek || peek.playerId !== playerId) return
    this.state.peek = null
    this.touch()
  }

  private resetAfk(playerId: number) {
    if (this.state.turnPlayerId !== playerId) return
    if (this.player(playerId).controller !== 'remote') return
    this.clearAfk()
    this.afkTimer = setTimeout(
      () => {
        if (this.state.turnPlayerId === playerId && this.state.stage === 'turn') {
          this.log(`⏳ ${this.player(playerId).name} 응답이 없어 자동으로 진행합니다.`, 'info')
          this.autoPlayFor(playerId)
        }
      },
      this.speed === 0 ? 80 : 45000,
    )
  }

  private consumeItem(actorId: number, item: ItemInstance) {
    const p = this.player(actorId)
    p.hand = p.hand.filter((i) => i.uid !== item.uid)
    p.handCount = p.hand.length
    this.discardItem(item)
    this.touch()
  }

  /* ----- 아이템 효과 --------------------------------------------- */

  private applyMsgBomb(actorId: number, targetId: number, uid: number) {
    const target = this.player(targetId)
    const entry = target.tray.find((t) => t.uid === uid)
    if (!entry || !isSeasoningIngredient(entry.name)) return
    entry.attached = [...entry.attached, 'msg-bomb']
    this.log(
      `💣 ${this.player(actorId).name} → ${target.name}의 ${entry.name}에 MSG 폭발! (심사 시 이 재료 −|점수|×2)`,
      'item',
    )
    if (target.controller === 'ai') this.say(targetId, pickQuip('bombed', this.random))
    this.touch()
  }

  private applyFoodCritic(actorId: number, targetId: number) {
    const target = this.player(targetId)
    this.markKnown(actorId, targetId)
    target.dishKnownByHuman = actorId === this.localPlayerId
    this.state.peek = { playerId: actorId, dishId: target.dishId!, kind: 'dish', label: target.name }
    this.log(`🕵️ ${this.player(actorId).name} → ${target.name}의 요리를 확인했습니다.`, 'item')
    if (target.controller === 'ai') this.say(targetId, pickQuip('critic', this.random))
    if (AI_PROFILES[actorId]) {
      const dist = this.beliefs[actorId][targetId]
      Object.keys(dist).forEach((d) => (dist[d] = d === target.dishId ? 0.99 : 0.01 / 19))
    }
    this.touch()
    this.after(3600, () => {
      if (this.state.peek && this.state.peek.playerId === actorId) {
        this.state.peek = null
        this.touch()
      }
    })
  }

  private applyHygiene(actorId: number, targetId: number) {
    const target = this.player(targetId)
    target.skipNextTurn = true
    this.log(`🚨 ${this.player(actorId).name} → ${target.name} 긴급위생검사 적발! 다음 턴 1회 휴식.`, 'item')
    if (target.controller === 'ai') this.say(targetId, pickQuip('hygiene', this.random))
    this.touch()
  }

  private applyDispose(actorId: number, targetId: number) {
    const target = this.player(targetId)
    if (target.tray.length === 0) return
    const idx = Math.floor(this.random() * target.tray.length)
    const removed = target.tray[idx]
    target.tray = target.tray.filter((_, i) => i !== idx)
    const destroyed = removed.attached.length
    this.log(
      `🗑 ${this.player(actorId).name} → ${target.name}의 ${removed.name} 폐기${destroyed ? ` (부착 아이템 ${destroyed}장 소멸)` : ''}`,
      'item',
    )
    if (target.controller === 'ai') this.say(targetId, pickQuip('dispose', this.random))
    this.touch()
  }

  private applySteal(actorId: number, targetId: number, uid: number) {
    const target = this.player(targetId)
    const actor = this.player(actorId)
    const entry = target.tray.find((t) => t.uid === uid)
    if (!entry) return
    target.tray = target.tray.filter((t) => t.uid !== uid)
    const destroyed = entry.attached.length
    actor.tray = [...actor.tray, { ...entry, attached: [] }]
    this.log(
      `🔎 ${actor.name} → ${target.name}의 ${entry.name} 가져옴${destroyed ? ' (부착 아이템 소멸)' : ''}`,
      'item',
    )
    if (target.controller === 'ai') this.say(targetId, pickQuip('stolen', this.random))
    this.touch()
  }

  /** AI가 커피의 여유를 사용: 자기 재료를 내놓고 상대의 선택을 기다린다(사람) 또는 즉시 교환(AI) */
  private beginAiTrade(actorId: number, targetId: number, ownUid: number) {
    const target = this.player(targetId)
    this.state.pending = { kind: 'coffee-break', step: 'target-give', actorId, targetId, ownUid }
    if (target.controller === 'ai') {
      this.resolveTrade(targetId)
    } else {
      this.beginTradeWait(targetId)
      this.touch()
    }
  }

  private applySwap(actorId: number, targetId: number, mineUid: number, theirsUid: number) {
    const target = this.player(targetId)
    const actor = this.player(actorId)
    const mine = actor.tray.find((t) => t.uid === mineUid)
    const theirs = target.tray.find((t) => t.uid === theirsUid)
    if (!mine || !theirs) return
    const attached = mine.attached.length + theirs.attached.length
    actor.tray = actor.tray.map((t) => (t.uid === mineUid ? { ...theirs, attached: [] } : t))
    target.tray = target.tray.map((t) => (t.uid === theirsUid ? { ...mine, attached: [] } : t))
    this.log(
      `☕ ${actor.name} ↔ ${target.name}: ${mine.name} ↔ ${theirs.name} 교환${attached ? ' (부착 아이템 소멸)' : ''}`,
      'item',
    )
    if (target.controller === 'ai') this.say(targetId, pickQuip('swap', this.random))
    this.touch()
  }

  private applyUltimate(actorId: number, uid: number) {
    const actor = this.player(actorId)
    const entry = actor.tray.find((t) => t.uid === uid)
    if (!entry) return
    entry.attached = [...entry.attached, 'ultimate-recipe']
    this.log(`📜 ${actor.name} → ${entry.name}에 궁극의 레시피 적용 (점수 2배)`, 'item')
    this.touch()
  }

  private orderError(actorId: number) {
    const actor = this.player(actorId)
    const drawn = this.drawIngredients(1)[0]
    if (!drawn) {
      this.log('발주 오류: 재료 더미가 비어 있습니다.', 'bad')
      return
    }
    actor.tray = [...actor.tray, { uid: drawn.uid, name: drawn.name, attached: [] }]
    this.syncDeckCounts()
    this.log(`📦 ${actor.name} → 발주 오류로 ${drawn.name}을(를) 받았습니다.`, 'item')
    this.touch()
  }

  /* ----- AI 턴 ---------------------------------------------------- */

  private aiTurn(id: number) {
    const st = this.state
    if (st.stage !== 'turn' || st.turnPlayerId !== id) return
    const p = this.player(id)
    const profile = AI_PROFILES[id]
    if (!profile) {
      this.autoPlayFor(id)
      return
    }

    const used = this.aiItemPhase(id)
    // 커피의 여유로 상대(사람)의 선택을 기다리는 중이면 턴을 잠시 멈춘다
    if (this.state.pending && this.state.pending.step === 'target-give') return
    if (!used && this.random() < 0.28) this.say(id, pickQuip('idle', this.random))
    else if (used) this.say(id, pickQuip('item', this.random))

    const peeked = this.consumeAiPeek()
    const choice = choiceFor({
      state: st,
      aiId: id,
      belief: this.beliefs[id] ?? {},
      rng: this.random,
      profile,
      knownCard: peeked,
    })
    if (choice.mode === 'take') {
      this.log(`🍴 ${p.name}: "이건 내가 가져갈게."`, 'info')
      this.placeCard(id, true)
    } else {
      this.log(`🎁 ${p.name}: "${this.player(choice.targetId).name}에게 잘 어울릴 것 같아."`, 'info')
      this.placeCard(choice.targetId, false)
    }
  }

  private aiItemPhase(id: number): boolean {
    const p = this.player(id)
    if (p.hand.length === 0) return false
    const profile = AI_PROFILES[id]
    const used: ItemKind[] = []
    let guard = 0
    while (used.length < 2 && guard < 6) {
      if (this.state.pending) break
      guard += 1
      const plan = this.planItem(id, profile.aggression)
      if (!plan) break
      const item = p.hand.find((i) => i.kind === plan.kind)
      if (!item) break
      this.consumeItem(id, item)
      used.push(plan.kind)
      this.executeAiItem(id, plan.kind, plan.targetId, plan.uid)
    }
    return used.length > 0
  }

  private planItem(
    id: number,
    aggression: number,
  ): { kind: ItemKind; targetId?: number; uid?: number; uid2?: number } | null {
    const st = this.state
    const me = this.player(id)
    const kinds = new Set(me.hand.map((i) => i.kind))
    const dish = DISH_BY_ID[me.dishId!]
    const leader = this.leaderId(id)

    if (kinds.has('msg-plus')) return { kind: 'msg-plus' }

    if (kinds.has('ultimate-recipe') && me.tray.length > 0) {
      const best = [...me.tray]
        .filter((t) => t.attached.length === 0)
        .map((t) => ({ t, v: ingredientValue(dish, t.name) }))
        .sort((a, b) => b.v - a.v)[0]
      if (best && best.v >= 5) return { kind: 'ultimate-recipe', uid: best.t.uid }
    }

    if (kinds.has('food-critic') && leader !== null) {
      const conf = this.confidence(id, leader)
      if (conf < 0.6) return { kind: 'food-critic', targetId: leader }
    }

    const leaderDish = leader !== null ? DISH_BY_ID[this.player(leader).dishId!] : null
    const leaderTray = leader !== null ? this.player(leader).tray : []

    if (kinds.has('expired-dispose') && leaderDish && leaderTray.length > 0) {
      const best = [...leaderTray]
        .map((t) => ({ t, v: ingredientValue(leaderDish, t.name) }))
        .sort((a, b) => b.v - a.v)[0]
      if (best && best.v >= 5 && this.random() < aggression + 0.25) return { kind: 'expired-dispose', targetId: leader! }
    }

    if (kinds.has('market-research') && leaderDish && leaderTray.length > 0) {
      const best = [...leaderTray]
        .map((t) => ({ t, v: ingredientValue(leaderDish, t.name) }))
        .sort((a, b) => b.v - a.v)[0]
      if (best && best.v >= 4 && this.random() < aggression) {
        return { kind: 'market-research', targetId: leader!, uid: best.t.uid }
      }
    }

    if (kinds.has('coffee-break') && leader !== null && me.tray.length > 0 && leaderTray.length > 0 && this.random() < aggression * 0.8) {
      const worstMine = [...me.tray]
        .map((t) => ({ t, v: ingredientValue(dish, t.name) }))
        .sort((a, b) => a.v - b.v)[0]
      // 상대가 자기 재료를 고르므로, 내 가장 나쁜 재료를 내놓고 리더와 교환을 시도한다
      if (worstMine) return { kind: 'coffee-break', targetId: leader!, uid: worstMine.t.uid }
    }

    if (kinds.has('hygiene-inspection') && leader !== null && st.roundIndex >= 1 && this.random() < aggression) {
      return { kind: 'hygiene-inspection', targetId: leader }
    }

    if (kinds.has('msg-bomb') && st.roundIndex >= 1 && this.random() < aggression * 0.9) {
      const bomb = this.pickBombTarget(id)
      if (bomb) return { kind: 'msg-bomb', targetId: bomb.targetId, uid: bomb.uid }
    }

    if (kinds.has('tasting-spoon') && st.centerRow.length > 0 && !st.centerRow[0].seenByHuman) {
      return { kind: 'tasting-spoon' }
    }

    if (kinds.has('order-error') && me.tray.length <= 3 && this.random() < 0.5) return { kind: 'order-error' }

    return null
  }

  private executeAiItem(id: number, kind: ItemKind, targetId?: number, uid?: number) {
    switch (kind) {
      case 'msg-plus':
        this.player(id).msgPlus += 1
        this.log(`✨ ${this.player(id).name} → MSG 추가 사용 (+3점 대기)`, 'item')
        this.touch()
        break
      case 'ultimate-recipe':
        if (uid) this.applyUltimate(id, uid)
        break
      case 'msg-bomb':
        if (targetId !== undefined && uid !== undefined) this.applyMsgBomb(id, targetId, uid)
        break
      case 'food-critic':
        if (targetId !== undefined) this.applyFoodCritic(id, targetId)
        break
      case 'hygiene-inspection':
        if (targetId !== undefined) this.applyHygiene(id, targetId)
        break
      case 'expired-dispose':
        if (targetId !== undefined) this.applyDispose(id, targetId)
        break
      case 'market-research':
        if (targetId !== undefined && uid) this.applySteal(id, targetId, uid)
        break
      case 'coffee-break':
        if (targetId !== undefined && uid !== undefined) this.beginAiTrade(id, targetId, uid)
        break
      case 'order-error':
        this.orderError(id)
        break
      case 'tasting-spoon': {
        const card = this.state.centerRow[0]
        if (card) {
          this.aiPeeked = card.name
          this.log(`🥄 ${this.player(id).name} → 맛보기 스푼으로 덱 맨 위 재료를 확인했습니다.`, 'item')
          this.touch()
        }
        break
      }
    }
  }

  private consumeAiPeek(): IngredientName | null {
    const v = this.aiPeeked
    this.aiPeeked = null
    return v
  }

  /** MSG 폭발 대상: 상대 급식판에서 그 상대에게 가장 이득인 조미료 카드 1장 */
  private pickBombTarget(actorId: number): { targetId: number; uid: number } | null {
    let best: { targetId: number; uid: number; value: number } | null = null
    for (const p of this.state.players) {
      if (p.id === actorId || !p.dishId) continue
      const dish = DISH_BY_ID[p.dishId]
      for (const entry of p.tray) {
        if (!isSeasoningIngredient(entry.name)) continue
        if (entry.attached.includes('msg-bomb')) continue
        const value = ingredientValue(dish, entry.name)
        if (value > 0 && (!best || value > best.value)) best = { targetId: p.id, uid: entry.uid, value }
      }
    }
    return best ? { targetId: best.targetId, uid: best.uid } : null
  }

  private leaderId(exceptId: number): number | null {
    let best: number | null = null
    let bestScore = -Infinity
    for (const p of this.state.players) {
      if (p.id === exceptId) continue
      if (p.dishId === null) continue
      const est = this.estimateScore(p)
      const threat = est + p.tokens * 12 + p.msgPlus * 3
      if (threat > bestScore) {
        bestScore = threat
        best = p.id
      }
    }
    return best
  }

  estimateScore(p: PlayerState): number {
    if (!p.dishId) return 0
    const dish = DISH_BY_ID[p.dishId]
    const seen = new Set<string>()
    let sum = 0
    for (const entry of p.tray) {
      if (seen.has(entry.name)) continue
      seen.add(entry.name)
      sum += ingredientValue(dish, entry.name)
    }
    return sum
  }

  private confidence(aiId: number, targetId: number): number {
    const dist = this.beliefs[aiId]?.[targetId]
    if (!dist) return 0
    return Math.max(...Object.values(dist))
  }

  /** 원격/로컬 자동 진행 (무응답·테스트용) */
  private autoPlayFor(id: number) {
    const st = this.state
    if (st.stage !== 'turn' || st.turnPlayerId !== id) return
    const p = this.player(id)
    const plus = p.hand.find((i) => i.kind === 'msg-plus')
    if (plus) {
      this.consumeItem(id, plus)
      p.msgPlus += 1
      this.log(`✨ ${p.name} → MSG 추가 사용`, 'item')
    }
    const choice = choiceFor({
      state: st,
      aiId: id,
      belief: this.beliefs[id] ?? {},
      rng: this.random,
      profile: { ...AI_PROFILES[1], aggression: 0.5 },
    })
    if (choice.mode === 'take') this.placeCard(id, true)
    else this.placeCard(choice.targetId, false)
  }

  /* ---------------------------------------------------------------- */
  /* 라운드 / 세트 종료                                                */
  /* ---------------------------------------------------------------- */

  private endRound() {
    const st = this.state
    st.stage = 'round-end'
    st.turnPlayerId = null
    st.pending = null
    st.roundSummary = `라운드 ${st.roundIndex + 1} 종료 — 남은 아이템을 회수해 더미에 섞습니다.`
    st.players.forEach((p) => {
      p.hand.forEach((i) => this.itemDiscard.push(i))
      p.hand = []
      p.handCount = 0
    })
    this.itemDeck = this.shuffle([...this.itemDeck, ...this.itemDiscard])
    this.itemDiscard = []
    this.syncDeckCounts()
    this.log(st.roundSummary, 'info')
    this.touch()

    this.after(1900, () => {
      const st2 = this.state
      if (st2.roundIndex < ROUNDS_PER_DISH - 1) {
        st2.roundIndex += 1
        this.startRound()
      } else {
        this.finishSet()
      }
    })
  }

  private scorePlayer(p: PlayerState): ScoreResult {
    const dish = DISH_BY_ID[p.dishId!]
    const rows: ScoreRow[] = []
    const seen = new Set<string>()
    let base = 0
    let afterRecipe = 0
    let goodCount = 0
    let badCount = 0
    let unmatchedCount = 0

    for (const entry of p.tray) {
      const counted = !seen.has(entry.name)
      if (counted) seen.add(entry.name)
      const value = ingredientValue(dish, entry.name)
      // 궁합에 없는 재료는 1장당 −1점이 기본값
      const raw = value === 0 ? -1 : value
      const doubled = entry.attached.includes('ultimate-recipe')
      const bombed = entry.attached.includes('msg-bomb')
      let finalValue = doubled ? raw * 2 : raw
      // MSG 폭발: 붙은 조미료 카드 점수를 무조건 −|점수|×2 (좋은 조미료 +5 → −10, 나쁜 −5 → −10, 무관 −1 → −2)
      if (bombed) finalValue = -Math.abs(finalValue) * 2
      const flavor: ScoreRow['flavor'] = value > 0 ? 'good' : value < 0 ? 'bad' : 'none'
      rows.push({ name: entry.name, value: finalValue, doubled, bombed, counted, flavor })
      if (!counted) continue
      if (flavor === 'good') goodCount += 1
      else if (flavor === 'bad') badCount += 1
      else unmatchedCount += 1
      base += finalValue
      afterRecipe += finalValue
    }

    const bonus = p.msgPlus * 3
    return {
      playerId: p.id,
      dishId: dish.id,
      rows,
      base,
      afterRecipe,
      bonus,
      total: base + bonus,
      goodCount,
      badCount,
      unmatchedCount,
      tokenAwarded: false,
    }
  }

  private finishSet() {
    const st = this.state
    st.stage = 'set-score'
    st.turnPlayerId = null
    const results = st.players.map((p) => this.scorePlayer(p))
    results.forEach((r) => {
      const p = this.player(r.playerId)
      p.setScore = r.total
      p.totalScoreSum = (p.totalScoreSum ?? 0) + r.total
    })

    const sorted = [...results].sort((a, b) => {
      if (b.total !== a.total) return b.total - a.total
      if (b.goodCount !== a.goodCount) return b.goodCount - a.goodCount
      if (a.badCount !== b.badCount) return a.badCount - b.badCount
      return 0
    })
    const top = sorted[0]
    const winners = sorted.filter(
      (r) => r.total === top.total && r.goodCount === top.goodCount && r.badCount === top.badCount,
    )
    winners.forEach((w) => {
      w.tokenAwarded = true
      this.player(w.playerId).tokens += 1
    })

    st.scoring = results
    st.setWinners = winners.map((w) => w.playerId)
    st.dishesRevealed = true
    st.players.forEach((p) => this.markKnown(p.id, p.id))
    st.players.forEach((p) => st.players.forEach((q) => this.markKnown(p.id, q.id)))
    const names = winners.map((w) => this.player(w.playerId).name).join(', ')
    this.log(
      `🏆 세트 ${st.setIndex + 1} 심사 — ${names}${winners.length > 1 ? ' (동점, 토큰 공동 획득)' : ''}: ${winners[0].total}점`,
      'score',
    )
    this.touch()
  }

  nextSet(playerId?: number) {
    const st = this.state
    if (st.stage !== 'set-score') return
    const host = st.players.find((p) => p.controller === 'local')
    if (playerId !== undefined && host && playerId !== host.id) return
    if (st.setIndex + 1 >= SETS_PER_GAME) {
      this.gameOver()
      return
    }
    st.setIndex += 1
    this.beginSet()
  }

  private gameOver() {
    const st = this.state
    st.stage = 'game-over'
    const ranking = [...st.players]
      .map((p) => ({ playerId: p.id, tokens: p.tokens, total: p.totalScoreSum ?? 0 }))
      .sort((a, b) => (b.tokens !== a.tokens ? b.tokens - a.tokens : b.total - a.total))
    st.finalRanking = ranking
    const champ = this.player(ranking[0].playerId)
    this.log(`👑 최종 우승: ${champ.name} (식기류 토큰 ${champ.tokens}개)`, 'score')
    this.touch()
  }
}

function forgetBeliefs(beliefs: Beliefs, aiId: number, amount: number) {
  const dist = beliefs[aiId]
  if (!dist) return
  Object.keys(dist).forEach((targetId) => {
    const d = dist[Number(targetId)]
    const uniform = 1 / DISHES.length
    Object.keys(d).forEach((dishId) => {
      d[dishId] = d[dishId] * (1 - amount) + uniform * amount
    })
  })
}
