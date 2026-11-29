import type { IngredientName, ItemKind } from '../data/gameData'

export type Stage =
  | 'title'
  | 'lobby'
  | 'set-intro'
  | 'round-roll'
  | 'round-reveal'
  | 'round-shuffle'
  | 'turn'
  | 'round-end'
  | 'set-score'
  | 'game-over'

export type Controller = 'local' | 'remote' | 'ai'

export interface IngredientInstance {
  uid: number
  name: IngredientName
}

export interface TrayEntry {
  uid: number
  name: IngredientName
  /** 재료에 부착된 재료 적용 아이템 (궁극의 레시피) */
  attached: ItemKind[]
}

export interface ItemInstance {
  uid: number
  kind: ItemKind
}

export interface CenterCard {
  uid: number
  name: IngredientName
  faceUp: boolean
  /** 이 뷰어가 이미 확인한 카드 (맛보기 스푼) */
  seenByHuman: boolean
}

export interface Speech {
  text: string
  at: number
}

export interface PlayerState {
  id: number
  name: string
  title: string
  isHuman: boolean
  controller: Controller
  avatar: string
  tray: TrayEntry[]
  hand: ItemInstance[]
  handCount: number
  dishId: string | null
  /** 이 뷰어가 상대 요리를 알고 있는지 (마스킹 결과) */
  dishKnownByHuman: boolean
  tokens: number
  msgPlus: number
  skipNextTurn: boolean
  speech: Speech | null
  setScore: number | null
  totalScoreSum?: number
}

export interface LogEntry {
  id: number
  text: string
  tone: 'info' | 'good' | 'bad' | 'item' | 'score'
  round: string
}

export interface DiceState {
  d8: number
  d6: number
  rolling: boolean
}

export type PendingStep = 'target' | 'own-material' | 'target-material' | 'row-card' | 'target-give'

export interface PendingAction {
  kind: ItemKind
  step: PendingStep
  actorId: number
  targetId: number | null
  ownUid: number | null
}

export interface ScoreRow {
  name: IngredientName
  value: number
  doubled: boolean
  /** MSG 폭발이 붙은 재료 (−|점수|×2) */
  bombed: boolean
  counted: boolean
  flavor: 'good' | 'bad' | 'none'
}

export interface ScoreResult {
  playerId: number
  dishId: string
  rows: ScoreRow[]
  base: number
  afterRecipe: number
  bonus: number
  total: number
  goodCount: number
  badCount: number
  unmatchedCount: number
  tokenAwarded: boolean
}

export interface GameState {
  version: number
  stage: Stage
  setIndex: number
  roundIndex: number
  players: PlayerState[]
  centerRow: CenterCard[]
  dice: DiceState
  turnPlayerId: number | null
  turnOrder: number[]
  turnIdx: number
  turnStage: 'item' | 'resolved'
  pending: PendingAction | null
  log: LogEntry[]
  ingredientDeckCount: number
  itemDeckCount: number
  usedDishes: string[]
  revealSeconds: number
  dishesRevealed: boolean
  peek: { playerId: number; dishId: string; kind: 'dish' | 'card'; label: string } | null
  scoring: ScoreResult[] | null
  setWinners: number[]
  roundSummary: string | null
  finalRanking: { playerId: number; tokens: number; total: number }[] | null
  autoAdvanceAt: number | null
  turnCount: number
  /** 이 상태를 보는 플레이어 좌석 */
  myPlayerId: number
  /** viewerId -> 알고 있는 요리 소유자 목록 */
  known: Record<string, number[]>
  introConfirmed: number[]
  waitingFor: number | null
}
