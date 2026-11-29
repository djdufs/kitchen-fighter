import type { GameState } from './types'

/**
 * 특정 플레이어(viewerId)에게 보여줄 상태로 마스킹한다.
 * - 다른 플레이어의 손패: 개수만 (handCount)
 * - 요리 카드: 심사 전에는 자신의 요리도 뒷면 (기억력 테스트), 음식 평론가로 확인한 상대만 공개
 * - 엿보기(peek)·아이템 대상 선택(pending): 해당 플레이어에게만
 */
export function maskState(state: GameState, viewerId: number): GameState {
  const revealed = state.dishesRevealed
  const knownList = state.known[String(viewerId)] ?? []
  return {
    ...state,
    myPlayerId: viewerId,
    // 로그는 최근 60개만 (전송량 절감)
    log: state.log.slice(-60),
    pending: state.pending && state.pending.actorId === viewerId ? state.pending : null,
    peek: state.peek && state.peek.playerId === viewerId ? state.peek : null,
    players: state.players.map((p) => {
      const mine = p.id === viewerId
      const known = revealed || knownList.includes(p.id)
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
