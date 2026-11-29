import type { GameState } from './types'

/**
 * 특정 플레이어(viewerId)에게 보여줄 상태로 마스킹한다.
 * - 다른 플레이어의 손패: 개수만 (handCount)
 * - 요리 카드: 내 요리는 항상 앞면(상시 공개), 상대 요리는 심사 전까지 뒷면
 *   (음식 평론가로 확인한 상대만 공개). 관전자(-1)는 자기 요리가 없으므로 전부 뒷면.
 * - 엿보기(peek)·아이템 대상 선택(pending): 해당 플레이어에게만
 *   (단, 커피의 여유 교환 요청은 교환 대상 플레이어에게도 보여야 한다)
 */
export function maskState(state: GameState, viewerId: number): GameState {
  const revealed = state.dishesRevealed
  const knownList = state.known[String(viewerId)] ?? []
  const pending = state.pending
  const pendingVisible =
    !!pending &&
    (pending.actorId === viewerId ||
      (pending.kind === 'coffee-break' && pending.step === 'target-give' && pending.targetId === viewerId))
  return {
    ...state,
    myPlayerId: viewerId,
    // 로그는 최근 60개만 (전송량 절감)
    log: state.log.slice(-60),
    pending: pendingVisible ? pending : null,
    peek: state.peek && state.peek.playerId === viewerId ? state.peek : null,
    players: state.players.map((p) => {
      const mine = viewerId >= 0 && p.id === viewerId
      const known = revealed || mine || knownList.includes(p.id)
      return {
        ...p,
        hand: mine ? p.hand : [],
        handCount: p.handCount,
        dishId: known ? p.dishId : null,
        dishKnownByHuman: known,
      }
    }),
  }
}
