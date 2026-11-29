import type { GameState } from '../game/types'
import type { GameEngine, SeatConfig } from '../game/engine'
import { maskState } from '../game/mask'
import type { Room } from './room'
import type { PresenceMember } from './realtime'

export interface GameClient {
  readonly myPlayerId: number
  readonly isHost: boolean
  readonly isSpectator: boolean
  onExit?: () => void
  subscribe(fn: () => void): () => void
  getSnapshot(): GameState
  take(): void
  give(targetId: number): void
  useItem(handUid: number): void
  pickTarget(targetId: number): void
  pickOwnMaterial(uid: number): void
  pickTargetMaterial(uid: number): void
  pickRowCard(uid: number): void
  tradeGive(uid: number): void
  cancel(): void
  closePeek(): void
  confirmDishes(): void
  nextSet(): void
  restart(): void
  exitToLobby(): void
  dispose(): void
}

/** 로컬(솔로) 클라이언트: 엔진을 직접 조작하고 마스킹된 스냅샷을 제공 */
export class LocalClient implements GameClient {
  readonly isHost = true
  readonly isSpectator = false
  onExit?: () => void
  protected cached: GameState
  private cachedVersion = -1
  private listeners = new Set<() => void>()
  private unsub: () => void

  constructor(
    readonly engine: GameEngine,
    readonly myPlayerId: number,
  ) {
    this.cached = maskState(engine.getSnapshot(), myPlayerId)
    this.cachedVersion = engine.getSnapshot().version
    this.unsub = engine.subscribe(() => {
      this.listeners.forEach((l) => l())
    })
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  getSnapshot = () => {
    const snap = this.engine.getSnapshot()
    if (snap.version !== this.cachedVersion) {
      this.cached = maskState(snap, this.myPlayerId)
      this.cachedVersion = snap.version
    }
    return this.cached
  }

  take() {
    this.engine.actTake(this.myPlayerId)
  }
  give(targetId: number) {
    this.engine.actGive(this.myPlayerId, targetId)
  }
  useItem(handUid: number) {
    this.engine.actUseItem(this.myPlayerId, handUid)
  }
  pickTarget(targetId: number) {
    this.engine.actPickTarget(this.myPlayerId, targetId)
  }
  pickOwnMaterial(uid: number) {
    this.engine.actPickOwnMaterial(this.myPlayerId, uid)
  }
  pickTargetMaterial(uid: number) {
    this.engine.actPickTargetMaterial(this.myPlayerId, uid)
  }
  pickRowCard(uid: number) {
    this.engine.actPickRowCard(this.myPlayerId, uid)
  }
  tradeGive(uid: number) {
    this.engine.actTradeGive(this.myPlayerId, uid)
  }
  cancel() {
    this.engine.actCancel(this.myPlayerId)
  }
  closePeek() {
    this.engine.closePeek(this.myPlayerId)
  }
  confirmDishes() {
    this.engine.confirmDishes(this.myPlayerId)
  }
  nextSet() {
    this.engine.nextSet()
  }
  restart() {
    this.engine.startGame()
  }
  exitToLobby() {
    this.onExit?.()
  }
  dispose() {
    this.unsub()
    this.engine.dispose()
    this.listeners.clear()
  }
}

/** 방장(호스트) 클라이언트: 엔진을 돌리고 좌석·관전자에게 마스킹된 상태를 전송 */
export class HostClient extends LocalClient {
  private flushTimer: ReturnType<typeof setTimeout> | null = null
  private stateUnsub: () => void
  private spectators: string[] = []

  constructor(
    engine: GameEngine,
    myPlayerId: number,
    private room: Room,
    private seats: SeatConfig[],
  ) {
    super(engine, myPlayerId)
    this.stateUnsub = engine.subscribe(() => this.scheduleFlush())
    room.handlers.onMessage = (msg, from) => this.handleMessage(msg, from)
    room.handlers.onMembers = (members) => this.handleMembers(members)
    this.handleMembers(room.members)
    this.scheduleFlush()
  }

  private seatClientIds() {
    return this.seats.map((s) => s.clientId).filter(Boolean) as string[]
  }

  private handleMembers(members: PresenceMember[]) {
    const seatClients = this.seatClientIds()
    this.spectators = members.map((m) => m.clientId).filter((c) => !seatClients.includes(c))
    this.broadcastState()
  }

  private scheduleFlush() {
    if (this.flushTimer) return
    this.flushTimer = setTimeout(() => {
      this.flushTimer = null
      this.broadcastState()
    }, 70)
  }

  broadcastState() {
    const snap = this.engine.getSnapshot()
    if (snap.stage === 'title' || snap.stage === 'lobby') return
    this.seats.forEach((seat, id) => {
      if (seat.controller !== 'remote') return
      this.room.send({ t: 'state', to: id, state: maskState(snap, id) })
    })
    this.spectators.forEach(() => {
      this.room.send({ t: 'state', to: -1, state: maskState(snap, -1) })
    })
  }

  /** 게스트/관전자 메시지 처리 (좌석의 clientId 와 일치해야 액션 허용) */
  handleMessage(msg: Record<string, unknown>, from: string) {
    const t = String(msg.t ?? '')
    const seatId = this.seats.findIndex((s) => s.controller === 'remote' && s.clientId === from)

    if (t === 'hello') {
      if (seatId >= 0) {
        this.room.send({ t: 'state', to: seatId, state: maskState(this.engine.getSnapshot(), seatId) })
      } else {
        this.room.send({ t: 'spectate', clientId: from })
        this.room.send({ t: 'state', to: -1, state: maskState(this.engine.getSnapshot(), -1) })
      }
      return
    }
    if (seatId < 0) return
    if (t !== 'action') return
    const kind = String(msg.kind ?? '')
    switch (kind) {
      case 'take':
        this.engine.actTake(seatId)
        break
      case 'give':
        this.engine.actGive(seatId, Number(msg.target))
        break
      case 'use':
        this.engine.actUseItem(seatId, Number(msg.uid))
        break
      case 'pickTarget':
        this.engine.actPickTarget(seatId, Number(msg.id))
        break
      case 'pickOwn':
        this.engine.actPickOwnMaterial(seatId, Number(msg.uid))
        break
      case 'pickTargetMat':
        this.engine.actPickTargetMaterial(seatId, Number(msg.uid))
        break
      case 'pickRow':
        this.engine.actPickRowCard(seatId, Number(msg.uid))
        break
      case 'tradeGive':
        this.engine.actTradeGive(seatId, Number(msg.uid))
        break
      case 'cancel':
        this.engine.actCancel(seatId)
        break
      case 'closePeek':
        this.engine.closePeek(seatId)
        break
      case 'confirm':
        this.engine.confirmDishes(seatId)
        break
      case 'nextSet':
        this.engine.nextSet()
        break
      case 'restart':
        this.engine.startGame()
        break
      default:
        break
    }
  }

  exitToLobby() {
    this.room.send({ t: 'lobby' })
    this.onExit?.()
  }

  dispose() {
    if (this.flushTimer) clearTimeout(this.flushTimer)
    this.stateUnsub()
    super.dispose()
  }
}

/** 게스트/관전자 클라이언트: 방장이 보내준 마스킹 상태를 그리고, 액션을 방장에게 전송 */
export class RemoteClient implements GameClient {
  readonly isHost = false
  readonly isSpectator: boolean
  onExit?: () => void
  private state: GameState
  private listeners = new Set<() => void>()
  private hello: ReturnType<typeof setInterval> | null = null
  private lastAt = Date.now()

  constructor(
    initial: GameState,
    readonly myPlayerId: number,
    private room: Room,
  ) {
    this.isSpectator = myPlayerId < 0
    this.state = initial
    this.hello = setInterval(() => {
      if (Date.now() - this.lastAt > 4000) this.room.send({ t: 'hello' })
    }, 5000)
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn)
    return () => {
      this.listeners.delete(fn)
    }
  }

  getSnapshot = () => this.state

  applyState(next: GameState) {
    if (!next) return
    this.lastAt = Date.now()
    if (next.version === this.state.version && next.stage === this.state.stage) return
    this.state = { ...next, myPlayerId: this.myPlayerId }
    this.listeners.forEach((l) => l())
  }

  private send(kind: string, extra: Record<string, unknown> = {}) {
    if (this.isSpectator) return
    this.room.send({ t: 'action', kind, ...extra })
  }

  take() {
    this.send('take')
  }
  give(targetId: number) {
    this.send('give', { target: targetId })
  }
  useItem(handUid: number) {
    this.send('use', { uid: handUid })
  }
  pickTarget(targetId: number) {
    this.send('pickTarget', { id: targetId })
  }
  pickOwnMaterial(uid: number) {
    this.send('pickOwn', { uid })
  }
  pickTargetMaterial(uid: number) {
    this.send('pickTargetMat', { uid })
  }
  pickRowCard(uid: number) {
    this.send('pickRow', { uid })
  }
  tradeGive(uid: number) {
    this.send('tradeGive', { uid })
  }
  cancel() {
    this.send('cancel')
  }
  closePeek() {
    this.send('closePeek')
  }
  confirmDishes() {
    this.send('confirm')
  }
  nextSet() {
    this.send('nextSet')
  }
  restart() {
    this.send('restart')
  }
  exitToLobby() {
    this.onExit?.()
  }
  dispose() {
    if (this.hello) clearInterval(this.hello)
    this.listeners.clear()
  }
}
