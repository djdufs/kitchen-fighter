import {
  ALL_INGREDIENTS,
  DISHES,
  DISH_BY_ID,
  ingredientValue,
  type DishDef,
  type IngredientName,
} from '../data/gameData'
import type { PlayerState } from './types'

/** AI별 신념: beliefs[aiId][targetPlayerId][dishId] = 확률 */
export type Beliefs = Record<number, Record<number, Record<string, number>>>

export interface AiProfile {
  memory: number // 세트 시작 시 상대 요리를 기억할 확률
  forget: number // 라운드마다 망각 비율
  aggression: number // 아이템 사용 성향
  skill: number // 판단 정확도 (실수 확률의 역)
}

export const AI_PROFILES: Record<number, AiProfile> = {
  1: { memory: 0.78, forget: 0.1, aggression: 0.6, skill: 0.8 }, // 묘한 셰프 — 균형
  2: { memory: 0.88, forget: 0.05, aggression: 0.75, skill: 0.95 }, // 냉철 셰프 — 기억력·분석
  3: { memory: 0.55, forget: 0.2, aggression: 0.9, skill: 0.55 }, // 덤벙 셰프 — 망각·저돌적
  4: { memory: 0.72, forget: 0.12, aggression: 0.7, skill: 0.8 }, // 호랑 조리사
}

const UNIFORM = 1 / DISHES.length

export function initBeliefs(players: PlayerState[], rng: () => number): Beliefs {
  const beliefs: Beliefs = {}
  for (const ai of players) {
    if (ai.isHuman) continue
    const profile = AI_PROFILES[ai.id]
    if (!profile) continue
    beliefs[ai.id] = {}
    for (const target of players) {
      if (target.id === ai.id) continue
      const dist: Record<string, number> = {}
      const remembered = rng() < profile.memory
      for (const dish of DISHES) {
        dist[dish.id] = remembered && dish.id === target.dishId ? 0.82 : (remembered ? 0.18 : 1) * UNIFORM
      }
      beliefs[ai.id][target.id] = dist
    }
  }
  return beliefs
}

/** 공개된 재료 1장을 보고 상대 요리 추정 분포를 갱신 */
export function observeMaterial(
  dist: Record<string, number>,
  ing: IngredientName,
): Record<string, number> {
  const next: Record<string, number> = {}
  let sum = 0
  for (const dish of DISHES) {
    const v = dish.harmony[ing]
    let w: number
    if (v !== undefined) w = Math.min(4, 1 + v / 3)
    else if (dish.bad === ing) w = 0.08
    else w = 0.55
    next[dish.id] = (dist[dish.id] ?? UNIFORM) * w
    sum += next[dish.id]
  }
  if (sum <= 0) return dist
  Object.keys(next).forEach((k) => (next[k] /= sum))
  return next
}

function dishWeights(dist: Record<string, number>): { dish: DishDef; p: number }[] {
  return DISHES.map((d) => ({ dish: d, p: dist[d.id] ?? UNIFORM }))
}

/** 다음에 나올 미지의 재료 1장이 해당 요리에 주는 기대 점수 */
function expectedGain(dist: Record<string, number>, known?: IngredientName | null): number {
  if (known) {
    return dishWeights(dist).reduce((s, { dish, p }) => s + p * ingredientValue(dish, known), 0)
  }
  // 재료 더미 구성비(80장)를 그대로 사전확률로 사용
  const total = ALL_INGREDIENTS.reduce((s, i) => s + i.count, 0)
  return dishWeights(dist).reduce((s, { dish, p }) => {
    let ev = 0
    for (const ing of ALL_INGREDIENTS) {
      ev += (ing.count / total) * ingredientValue(dish, ing.name)
    }
    return s + p * ev
  }, 0)
}

export interface ChoiceInput {
  state: import('./types').GameState
  aiId: number
  belief: Record<number, Record<string, number>>
  rng: () => number
  profile: AiProfile
  knownCard?: IngredientName | null
}

export type Choice = { mode: 'take' } | { mode: 'give'; targetId: number }

export function choiceFor({ state, aiId, belief, rng, profile, knownCard }: ChoiceInput): Choice {
  const me = state.players[aiId]
  const others = state.players.filter((p) => p.id !== aiId && p.dishId)
  const myDist: Record<string, number> = {}
  DISHES.forEach((d) => (myDist[d.id] = d.id === me.dishId ? 1 : 0))

  const takeValue = expectedGain(myDist, knownCard)

  const scored = others.map((p) => {
    const dist = belief[p.id] ?? Object.fromEntries(DISHES.map((d) => [d.id, UNIFORM]))
    const gain = expectedGain(dist, knownCard)
    const est = state.players
      .filter((q) => q.id !== aiId)
      .map((q) => q.tokens * 12)
      .reduce((a, b) => Math.max(a, b), 0)
    const threat = 1 + 0.2 * p.tokens + (p.tokens >= est / 12 ? 0.15 : 0)
    // 상대가 얻는 만큼 이득이므로 부호를 뒤집는다
    return { targetId: p.id, value: -gain * threat, gain }
  })

  scored.sort((a, b) => b.value - a.value)

  // 실수 확률
  if (rng() > profile.skill) {
    const pool = scored.length > 0 ? scored : []
    if (pool.length > 0 && rng() < 0.5) return { mode: 'give', targetId: pool[Math.floor(rng() * pool.length)].targetId }
    return { mode: 'take' }
  }

  const bestGive = scored[0]
  if (bestGive && bestGive.value > takeValue * 0.9 && bestGive.gain < 0.05) {
    return { mode: 'give', targetId: bestGive.targetId }
  }
  if (bestGive && takeValue <= 0.02 && bestGive.gain >= 0) {
    return { mode: 'give', targetId: bestGive.targetId }
  }
  return { mode: 'take' }
}

export function probabilityOfDish(dist: Record<string, number>, dishId: string) {
  return dist[dishId] ?? 0
}

const QUIPS: Record<string, string[]> = {
  idle: [
    '흠… 이 재료는 누구에게 가야 할까?',
    '냄새만으로는 알 수 없네.',
    '냉장고 문이 그립군.',
    '오늘은 감이 좋은데?',
  ],
  item: [
    '이 정도 카드는 써야지.',
    '아이템은 아껴두면 못 써.',
    '내 요리에 방해꾼이 필요하겠어.',
    '레시피를 하나 더 붙여볼까.',
  ],
  bombed: [
    '이게 무슨 맛이야…!',
    'MSG를 1kg이나?!',
    '내 요리가 망했어…',
  ],
  critic: [
    '평론가님이 오셨네요, 어서 오세요!',
    '제 요리를 보시다니 부끄럽네요.',
    '어… 그 요리는 아직 덜 익었는데…',
  ],
  hygiene: [
    '위생검사라니, 오늘 문 닫아야겠어.',
    '도마는 방금 씻었는데요?!',
    '한 턴은 쉬어야겠네.',
  ],
  dispose: [
    '내 재료를 버렸다고?!',
    '그건 아껴둔 재료였는데…',
    '유통기한이 그렇게 짧았나.',
  ],
  stolen: [
    '내 재료를 가져가?',
    '그건 내 거야!',
    '시장조사는 반칙이야…',
  ],
  swap: [
    '커피 한 잔 하자고 이걸?',
    '이 재료가 더 좋아 보이는데.',
    '공정한 거래였네.',
  ],
}

export function pickQuip(kind: string, rng: () => number): string {
  const pool = QUIPS[kind] ?? QUIPS.idle
  return pool[Math.floor(rng() * pool.length)]
}

export function dishNameOf(dishId: string): string {
  return DISH_BY_ID[dishId]?.name ?? '???'
}
