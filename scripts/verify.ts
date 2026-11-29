/* 검증 스크립트
 * (1) 내 요리 상시 공개 마스킹 (관전자·상대 마스킹 유지)
 * (2) MSG 폭발: 상대 조미료 카드에 부착 + 그 카드만 −|점수|×2
 * (3) 10초 공개
 * (4) 커피의 여유: 각자 줄 재료 1장 선택, AI 즉시 / 사람은 pendingTrade 후 제출, 타임아웃 자동
 */
import { GameEngine, DEFAULT_SEATS } from '../src/game/engine'
import { maskState } from '../src/game/mask'
import { DISH_BY_ID } from '../src/data/gameData'
import type { PlayerState, ScoreResult, PendingAction } from '../src/game/types'

let failures = 0
function check(label: string, ok: boolean, detail?: unknown) {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : ` → ${JSON.stringify(detail)}`}`)
  if (!ok) failures += 1
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

function newEngine(seed = 42) {
  return new GameEngine({ seed, speed: 0, playerCount: 4, seats: DEFAULT_SEATS, autoLocal: true })
}

async function main() {
  const engine = newEngine()
  const st = engine.state as unknown as {
    players: PlayerState[]
    stage: string
    turnPlayerId: number | null
    turnStage: 'item' | 'resolved'
    pending: PendingAction | null
    dishesRevealed: boolean
    known: Record<string, number[]>
  }

  /* ---------------- 1. 마스킹: 내 요리는 상시 앞면 ---------------- */
  st.players[0].dishId = 'budae'
  st.players[1].dishId = 'gukbap'
  st.players[2].dishId = 'japchae'
  st.players[3].dishId = 'tteokbokki'
  st.dishesRevealed = false
  st.known = {}

  const mine = maskState(engine.getSnapshot(), 0)
  const other = maskState(engine.getSnapshot(), 1)
  const spectator = maskState(engine.getSnapshot(), -1)

  check('내 요리는 심사 전에도 앞면(내 시점)', mine.players[0].dishId === 'budae', mine.players[0].dishId)
  check('상대 요리는 내 시점에서 뒷면', mine.players[1].dishId === null, mine.players[1].dishId)
  check('상대 시점에서도 각자 자기 요리만 앞면', other.players[1].dishId === 'gukbap' && other.players[0].dishId === null)
  check('관전자는 모든 요리 뒷면', spectator.players.every((p) => p.dishId === null))
  check(
    '심사 중에는 모두 앞면',
    maskState({ ...engine.getSnapshot(), dishesRevealed: true }, 0).players.every((p) => p.dishId !== null),
  )

  /* ---------------- 2. MSG 폭발 ---------------- */
  const bombUser = st.players[0]
  const victim = st.players[1]
  bombUser.controller = 'local'
  bombUser.hand = [{ uid: 9001, kind: 'msg-bomb' }]
  victim.dishId = 'budae'
  victim.tray = [
    { uid: 101, name: '간장', attached: [] },
    { uid: 102, name: '햄', attached: [] },
    { uid: 103, name: '소금', attached: [] },
  ]
  st.stage = 'turn'
  st.turnPlayerId = 0
  st.turnStage = 'item'

  victim.tray = []
  engine.actUseItem(0, 9001)
  check('상대 급식판에 조미료가 없으면 MSG 폭발 사용 불가', bombUser.hand.length === 1 && st.pending === null, {
    hand: bombUser.hand.length,
    pending: st.pending,
  })

  victim.tray = [
    { uid: 101, name: '간장', attached: [] },
    { uid: 102, name: '햄', attached: [] },
    { uid: 103, name: '소금', attached: [] },
  ]
  engine.actUseItem(0, 9001)
  check('상대 선택 단계 진입', st.pending?.kind === 'msg-bomb' && st.pending?.step === 'target', st.pending)
  engine.actPickTarget(0, 1)
  check('조미료 카드 선택 단계 진입', st.pending?.step === 'target-material', st.pending)
  engine.actPickTargetMaterial(0, 102)
  check('비조미료 카드에는 부착되지 않음', victim.tray[1].attached.length === 0, victim.tray[1].attached)
  engine.actPickTargetMaterial(0, 101)
  check('조미료 카드에 MSG 폭발 부착', victim.tray[0].attached.includes('msg-bomb'), victim.tray[0].attached)
  check('아이템 소모', bombUser.hand.length === 0, bombUser.hand)

  victim.tray = [
    { uid: 101, name: '간장', attached: ['msg-bomb'] },
    { uid: 102, name: '햄', attached: [] },
    { uid: 103, name: '소금', attached: ['msg-bomb'] },
    { uid: 104, name: '고추장', attached: ['msg-bomb'] },
    { uid: 105, name: '김', attached: ['msg-bomb'] },
  ]
  const scoring = (engine as unknown as { scorePlayer(p: PlayerState): ScoreResult }).scorePlayer(victim)
  const byName = Object.fromEntries(scoring.rows.map((r) => [r.name, r]))
  check('간장 +3 → −6', byName['간장'].value === -6 && byName['간장'].bombed, byName['간장'])
  check('햄 +6 그대로', byName['햄'].value === 6 && !byName['햄'].bombed, byName['햄'])
  check('무관 조미료 소금 −1 → −2', byName['소금'].value === -2, byName['소금'])
  check('고추장 +4 → −8', byName['고추장'].value === -8, byName['고추장'])
  check('나쁜 재료 −5 → −10', byName['김'].value === -10, byName['김'])
  check('합계 = −20', scoring.total === -20 && scoring.afterRecipe === -20, scoring)
  check('부착된 재료 4장만 반영', scoring.rows.filter((r) => r.bombed).length === 4, scoring.rows)

  victim.tray = [
    { uid: 101, name: '간장', attached: ['msg-bomb'] },
    { uid: 102, name: '햄', attached: [] },
  ]
  ;(engine as unknown as { applySteal(a: number, t: number, uid: number): void }).applySteal(0, 1, 101)
  const stolen = st.players[0].tray.find((t) => t.uid === 101)
  check('압수된 카드는 부착 아이템이 사라짐', !!stolen && stolen.attached.length === 0, stolen)
  engine.dispose()

  /* ---------------- 3. 10초 공개 ---------------- */
  const e2 = newEngine(7)
  ;(e2 as unknown as { beginSet(): void }).beginSet()
  check('세트 시작 공개 안내가 10초', e2.state.log.some((l) => l.text.includes('10초')), e2.state.log.map((l) => l.text))
  e2.dispose()

  /* ---------------- 4. 커피의 여유 ---------------- */
  // (a) 사람 상대: 사용자가 낼 재료를 고르면 pendingTrade로 넘어가고, 상대 화면에 요청이 보인다
  {
    const e = newEngine(11)
    const s = e.state as unknown as typeof st
    const a = s.players[0]
    const b = s.players[1]
    a.controller = 'local'
    b.controller = 'local' // 사람(방장이 아닌 사람) 흉내
    a.dishId = 'budae'
    b.dishId = 'gukbap'
    a.tray = [{ uid: 301, name: '햄', attached: ['ultimate-recipe'] }]
    b.tray = [
      { uid: 401, name: '돼지고기', attached: ['msg-bomb'] },
      { uid: 402, name: '김', attached: [] },
    ]
    a.hand = [{ uid: 5001, kind: 'coffee-break' }]
    s.stage = 'turn'
    s.turnPlayerId = 0
    s.turnStage = 'item'
    s.pending = null

    e.actUseItem(0, 5001)
    check('커피의 여유: 상대 선택 단계', s.pending?.step === 'target', s.pending)
    e.actPickTarget(0, 1)
    check('커피의 여유: 내가 낼 재료 선택 단계', s.pending?.step === 'own-material', s.pending)
    e.actPickOwnMaterial(0, 301)
    check(
      '커피의 여유: 상대 대기(pendingTrade)로 전환',
      s.pending?.step === 'target-give' && s.pending?.ownUid === 301,
      s.pending,
    )
    check('아이템은 내 재료 선택 시 소모', a.hand.length === 0, a.hand)
    const viewB = maskState(e.getSnapshot(), 1)
    const viewC = maskState(e.getSnapshot(), 2)
    check('상대 화면에는 교환 요청이 보인다', viewB.pending?.step === 'target-give' && viewB.pending?.targetId === 1)
    check('제3자 화면에는 pending이 보이지 않는다', viewC.pending === null, viewC.pending)

    e.actTradeGive(0, 402) // 사용자 본인은 제출 불가
    check('아이템 사용자는 상대 재료를 대신 고를 수 없다', s.pending?.step === 'target-give', s.pending)

    e.actTradeGive(1, 402)
    check('상대가 고른 재료로 교환 완료', s.pending === null, s.pending)
    check(
      '교환 결과: 내 재료 → 상대, 상대 재료 → 나',
      a.tray.some((t) => t.uid === 402) && b.tray.some((t) => t.uid === 301),
      { a: a.tray, b: b.tray },
    )
    check(
      '교환으로 이동한 재료의 부착 아이템은 소멸',
      a.tray.find((t) => t.uid === 402)!.attached.length === 0 && b.tray.find((t) => t.uid === 301)!.attached.length === 0,
      { a: a.tray, b: b.tray },
    )
    check('교환 후에도 사용자의 턴이 유지된다', s.turnPlayerId === 0 && s.turnStage === 'item' && s.stage === 'turn')
    e.dispose()
  }

  // (b) AI 상대: 즉시 AI가 가장 불리한 재료를 골라 교환
  {
    const e = newEngine(12)
    const s = e.state as unknown as typeof st
    const a = s.players[0]
    const b = s.players[1]
    a.controller = 'local'
    b.controller = 'ai'
    a.dishId = 'budae'
    b.dishId = 'budae'
    a.tray = [{ uid: 311, name: '김', attached: [] }]
    b.tray = [
      { uid: 411, name: '간장', attached: [] }, // +3
      { uid: 412, name: '김', attached: [] }, // −5 (가장 불리)
    ]
    a.hand = [{ uid: 5011, kind: 'coffee-break' }]
    s.stage = 'turn'
    s.turnPlayerId = 0
    s.turnStage = 'item'
    s.pending = null
    e.actUseItem(0, 5011)
    e.actPickTarget(0, 1)
    e.actPickOwnMaterial(0, 311)
    check('AI 상대는 즉시 교환 완료', s.pending === null, s.pending)
    check('AI는 가장 불리한 재료(김)를 내놓는다', a.tray.some((t) => t.uid === 412) && b.tray.some((t) => t.uid === 311), {
      a: a.tray,
      b: b.tray,
    })
    e.dispose()
  }

  // (c) 사람 상대가 응답하지 않으면 타임아웃으로 자동 교환 (speed 0 → 80ms)
  {
    const e = newEngine(13)
    const s = e.state as unknown as typeof st
    const a = s.players[0]
    const b = s.players[1]
    a.controller = 'local'
    b.controller = 'remote'
    a.dishId = 'budae'
    b.dishId = 'budae'
    a.tray = [{ uid: 321, name: '김', attached: [] }]
    b.tray = [
      { uid: 421, name: '간장', attached: [] },
      { uid: 422, name: '김', attached: [] },
    ]
    a.hand = [{ uid: 5021, kind: 'coffee-break' }]
    s.stage = 'turn'
    s.turnPlayerId = 0
    s.turnStage = 'item'
    s.pending = null
    e.actUseItem(0, 5021)
    e.actPickTarget(0, 1)
    e.actPickOwnMaterial(0, 321)
    check('원격 상대: 대기 상태', s.pending?.step === 'target-give', s.pending)
    await sleep(220)
    check('무응답 시 자동 교환으로 정리', s.pending === null, s.pending)
    check('자동 교환도 AI와 동일하게 가장 불리한 재료', a.tray.some((t) => t.uid === 422), a.tray)
    e.dispose()
  }

  /* ---------------- 5. 엿보기는 모달에서만, 보드 카드는 뒷면 유지 ---------------- */
  {
    const e = newEngine(21)
    const s = e.state as unknown as typeof st
    s.stage = 'turn'
    s.turnPlayerId = 0
    s.turnStage = 'item'
    s.centerRow = [
      { uid: 601, name: '달걀', faceUp: false, seenByHuman: false },
      { uid: 602, name: '대파', faceUp: false, seenByHuman: false },
    ] as typeof s extends { centerRow: infer C } ? C : never
    s.players[0].hand = [{ uid: 5051, kind: 'tasting-spoon' }]
    e.actUseItem(0, 5051)
    check('맛보기 스푼: 카드 선택 단계', s.pending?.step === 'row-card', s.pending)
    e.actPickRowCard(0, 601)
    check('맛보기 스푼: peek 모달에 재료 공개', e.state.peek?.label === '달걀', e.state.peek)
    check(
      '맛보기 스푼: 보드 카드는 계속 뒷면(faceUp=false)',
      e.state.centerRow.every((c) => !c.faceUp && !c.seenByHuman),
      e.state.centerRow,
    )
    const view = maskState(e.getSnapshot(), 0)
    check('맛보기 스푼: 다른 시점에도 앞면이 되지 않는다', view.centerRow.every((c) => !c.faceUp), view.centerRow)
    e.dispose()
  }

  {
    const e = newEngine(22)
    const s = e.state as unknown as typeof st
    s.stage = 'turn'
    s.turnPlayerId = 0
    s.turnStage = 'item'
    s.players[0].dishId = 'budae'
    s.players[1].dishId = 'jeyuk'
    s.players[0].hand = [{ uid: 5061, kind: 'food-critic' }]
    e.actUseItem(0, 5061)
    e.actPickTarget(0, 1)
    const target = e.state.players[1]
    check('음식 평론가: peek 모달에 상대 요리 공개', e.state.peek?.kind === 'dish' && e.state.peek?.dishId === 'jeyuk', e.state.peek)
    check('음식 평론가: 확인한 요리는 기억(dishKnownByHuman)으로 남김', target.dishKnownByHuman === true, target.dishKnownByHuman)
    check('음식 평론가: 심사 전에는 dishesRevealed=false (보드 뒷면 렌더 조건)', e.state.dishesRevealed === false)
    e.dispose()
  }

  console.log(failures === 0 ? '\nALL CHECKS PASSED' : `\n${failures} CHECK(S) FAILED`)
  process.exit(failures === 0 ? 0 : 1)
}

main()
