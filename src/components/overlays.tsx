import { useState, type ReactNode } from 'react'
import { DISHES, DISH_BY_ID } from '../data/gameData'
import { dishImage, ingImage } from '../game/assets'
import { useClient, useGameState } from '../game/store'
import { DishCard, IngredientCard } from './cards'
import { PlayerAvatar } from './PlayerAvatar'

export function Modal({
  open,
  onClose,
  title,
  children,
  wide,
  footer,
}: {
  open: boolean
  onClose: () => void
  title: ReactNode
  children: ReactNode
  wide?: boolean
  footer?: ReactNode
}) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-cocoa-dark/70 p-0 backdrop-blur-sm sm:items-center sm:p-4" onClick={onClose}>
      <div
        onClick={(e) => e.stopPropagation()}
        className={`anim-pop flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-[3px] border-cocoa-dark bg-paper shadow-2xl sm:rounded-3xl ${
          wide ? 'sm:max-w-4xl' : 'sm:max-w-2xl'
        }`}
      >
        <div className="flex items-center gap-2 border-b-2 border-cocoa/15 bg-cream-deep/70 px-3 py-2">
          <div className="font-display text-[15px] text-cocoa-dark">{title}</div>
          <button onClick={onClose} className="btn btn-ghost ml-auto !rounded-lg !px-2 !py-0.5 text-[12px]">
            닫기 ✕
          </button>
        </div>
        <div className="thin-scroll flex-1 overflow-y-auto px-3 py-3 text-[12.5px] leading-relaxed text-cocoa-dark">
          {children}
        </div>
        {footer && <div className="border-t-2 border-cocoa/15 bg-cream-deep/50 px-3 py-2">{footer}</div>}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 요리 카드 크게 보기                                                 */
/* ------------------------------------------------------------------ */

export function DishDetailModal({
  dishId,
  onClose,
  ownerName,
}: {
  dishId: string | null
  onClose: () => void
  ownerName?: string
}) {
  const dish = dishId ? DISH_BY_ID[dishId] : null
  const harmony = dish ? Object.entries(dish.harmony).sort((a, b) => b[1] - a[1]) : []
  return (
    <Modal
      open={!!dish}
      onClose={onClose}
      title={dish ? <span>🍲 {dish.name}{ownerName ? <span className="ml-1 text-[11px] font-normal text-cocoa/60">· {ownerName}</span> : null}</span> : ''}
      wide
    >
      {dish && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <img
            src={dishImage(dish.id)}
            alt={dish.name}
            className="mx-auto block w-full max-w-[320px] shrink-0 rounded-xl border-2 border-cocoa/35 shadow-[0_6px_16px_rgba(60,31,13,0.3)] sm:mx-0 sm:w-[300px]"
            draggable={false}
          />
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] leading-relaxed text-cocoa-dark">{dish.flavor}</p>

            <div className="mt-2 flex items-center gap-1.5">
              <span className="font-display text-[13px] text-brand-dark">궁합 좋은 재료</span>
              <span className="chip bg-brand/15 text-[9px] text-brand-dark">+ 점수</span>
            </div>
            <div className="mt-1 grid grid-cols-2 gap-1 sm:grid-cols-3">
              {harmony.map(([name, score]) => (
                <span
                  key={name}
                  className="flex min-w-0 items-center gap-1 rounded-lg border border-brand/30 bg-cream-light px-1.5 py-1"
                >
                  <img src={ingImage(name)} alt={name} className="h-6 w-6 shrink-0 rounded object-cover ring-1 ring-cocoa/15" />
                  <span className="min-w-0 flex-1 truncate text-[11px] font-medium text-cocoa-dark">{name}</span>
                  <b className="text-[12px] text-brand-dark">+{score}</b>
                </span>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-1.5 rounded-lg border-2 border-wine/40 bg-wine/10 px-2 py-1.5">
              <img src={ingImage(dish.bad)} alt={dish.bad} className="h-7 w-7 shrink-0 rounded object-cover ring-1 ring-wine/30" />
              <span className="font-display text-[12px] text-wine">궁합 나쁜 재료</span>
              <span className="text-[12px] font-bold text-cocoa-dark">{dish.bad}</span>
              <b className="ml-auto font-display text-[15px] text-wine">−5</b>
            </div>

            <p className="mt-2 rounded-lg bg-cream-deep/60 px-2 py-1.5 text-[10.5px] leading-relaxed text-cocoa/70">
              궁합에 없는 재료는 1장당 −1점, 같은 재료는 1장만 반영됩니다. 궁극의 레시피는 그 재료 점수를 ×2, MSG 폭발은 그 조미료
              카드 점수를 −|점수|×2로 바꿉니다.
            </p>
          </div>
        </div>
      )}
    </Modal>
  )
}

/* ------------------------------------------------------------------ */
/* 요리 공개 연출                                                     */
/* ------------------------------------------------------------------ */

export function SetIntroOverlay() {
  const state = useGameState()
  const client = useClient()
  if (state.stage !== 'set-intro') return null
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-cocoa-dark/80 p-2 backdrop-blur-sm sm:items-center">
      <div className="anim-pop my-auto w-full min-w-0 max-w-3xl rounded-3xl border-[3px] border-cocoa-dark bg-paper p-3 shadow-2xl sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip bg-brand text-white">세트 {state.setIndex + 1}</span>
          <h2 className="font-display text-[18px] text-cocoa-dark sm:text-[22px]">요리 4장이 공개됩니다!</h2>
          <div className="ml-auto flex items-center gap-2">
            <div className="relative grid h-11 w-11 place-items-center rounded-full border-[3px] border-wine bg-cream-light">
              <span className="font-display text-[18px] text-wine">{Math.max(0, state.revealSeconds)}</span>
            </div>
            <button
              onClick={() => client.confirmDishes()}
              disabled={client.isSpectator}
              className="btn btn-primary px-3 py-1.5 text-[13px]"
            >
              확인 완료
            </button>
          </div>
        </div>
        <p className="mt-1 text-[11.5px] text-cocoa/70">
          10초(또는 확인 완료를 누를 때까지) 모두의 요리가 공개됩니다. 이후 상대 요리는 뒷면이 되고, 내 요리는 계속 앞면으로 확인할 수
          있습니다(눌러서 크게 보기).
        </p>
        <div className={`mt-2 grid min-w-0 grid-cols-2 gap-2 ${state.players.length >= 5 ? 'sm:grid-cols-3 lg:grid-cols-5' : 'sm:grid-cols-4'}`}>
          {state.players.map((p) => (
            <div
              key={p.id}
              className={`relative min-w-0 rounded-2xl border-2 p-1.5 ${
                p.isHuman ? 'border-brand bg-brand/10 shadow-[0_0_0_3px_rgba(229,115,36,0.2)]' : 'border-cocoa/20 bg-cream-light/70'
              }`}
            >
              <div className="mb-1 flex items-center gap-1">
                <PlayerAvatar id={p.id} size={22} />
                <span className="truncate font-display text-[11.5px]">{p.name}</span>
                {p.isHuman && <span className="chip ml-auto bg-brand text-[9px] text-white">내 요리</span>}
              </div>
              <DishCard dishId={p.dishId} faceUp className="anim-pop" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 심사 결과                                                          */
/* ------------------------------------------------------------------ */

export function ScoringOverlay() {
  const state = useGameState()
  const client = useClient()
  const [detail, setDetail] = useState<{ dishId: string; name: string } | null>(null)
  if (state.stage !== 'set-score' || !state.scoring) return null
  const last = state.setIndex + 1 >= 3

  // 요약 배너: 이번 세트 우승자·순위·누적 토큰 순위
  const winners = state.scoring.filter((r) => state.setWinners.includes(r.playerId))
  const top = winners[0]
  const jointWin = winners.length > 1
  const tiedWith = state.scoring.filter((r) => top && r.total === top.total && !state.setWinners.includes(r.playerId))
  let reason = top ? `최고 점수 ${top.total}점` : ''
  if (top && jointWin) reason = `동점 공동 우승 (${top.total}점)`
  else if (top && tiedWith.length > 0) {
    const sameGood = tiedWith.some((r) => r.goodCount === top.goodCount)
    reason = sameGood
      ? `동점 ${top.total}점 — 나쁜 재료가 적어 우승`
      : `동점 ${top.total}점 — 궁합 재료 ${top.goodCount}개로 우승`
  }
  const setRank = [...state.scoring].sort(
    (a, b) => b.total - a.total || b.goodCount - a.goodCount || a.badCount - b.badCount,
  )
  const tokenRank = [...state.players].sort(
    (a, b) => b.tokens - a.tokens || (b.totalScoreSum ?? 0) - (a.totalScoreSum ?? 0),
  )
  const nameOf = (id: number) => (id === state.myPlayerId ? '나' : state.players[id].name)
  return (
    <div className="fixed inset-0 z-40 flex items-start justify-center overflow-y-auto bg-cocoa-dark/85 p-2 backdrop-blur-sm sm:items-center">
      <div className="anim-pop my-auto w-full min-w-0 max-w-5xl rounded-3xl border-[3px] border-cocoa-dark bg-paper p-3 shadow-2xl sm:p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[22px]">🏆</span>
          <h2 className="font-display text-[19px] text-cocoa-dark">세트 {state.setIndex + 1} 최종 심사</h2>
          <span className="chip bg-cream-deep text-cocoa/80">
            요리에 궁합 좋은 재료 + / 나쁜 재료 −5 / 궁합에 없는 재료 −1 (같은 재료 1장만 반영)
          </span>
          <button
            onClick={() => client.nextSet()}
            disabled={client.isSpectator}
            className="btn btn-wine ml-auto px-3 py-1.5 text-[13px]"
          >
            {last ? '최종 결과 보기 →' : '다음 세트 →'}
          </button>
        </div>

        {/* 한눈에 보는 세트 요약 */}
        {top && (
          <div className="mt-2 rounded-2xl border-2 border-gold bg-gradient-to-r from-gold/25 via-cream-light/80 to-cream-light/60 p-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="chip bg-gold text-[10px] font-black text-cocoa-dark">세트 {state.setIndex + 1} 요약</span>
              <span className="text-[15px]">🏆</span>
              <b className="font-display text-[13.5px] text-cocoa-dark">
                {winners.map((w) => nameOf(w.playerId)).join(' · ')}
              </b>
              <span className="chip bg-cream-light text-[10px] text-cocoa/80">
                {DISH_BY_ID[top.dishId]?.name ?? '요리'}
              </span>
              <span className="font-display text-[15px] leading-none text-wine">{top.total}점</span>
              <span className="text-[10px] text-cocoa/60">{reason}</span>
              <span className="ml-auto whitespace-nowrap rounded-full bg-wine px-2 py-0.5 text-[10px] font-black text-white">
                🍽 식기류 토큰 +1{jointWin ? ' (공동)' : ''}
              </span>
            </div>
            <div className="mt-1.5 grid gap-1 sm:grid-cols-2">
              <div className="flex flex-wrap items-center gap-1">
                <span className="shrink-0 text-[10px] font-bold text-cocoa/60">이번 세트 점수</span>
                {setRank.map((r, i) => (
                  <span
                    key={r.playerId}
                    className={`chip text-[9.5px] ${
                      i === 0 ? 'bg-gold text-cocoa-dark' : 'bg-cream-deep text-cocoa/80'
                    } ${r.playerId === state.myPlayerId ? 'ring-1 ring-brand' : ''}`}
                  >
                    {i + 1}. {nameOf(r.playerId)} <b>{r.total}</b>
                  </span>
                ))}
              </div>
              <div className="flex flex-wrap items-center gap-1">
                <span className="shrink-0 text-[10px] font-bold text-cocoa/60">누적 토큰</span>
                {tokenRank.map((p, i) => (
                  <span
                    key={p.id}
                    className={`chip text-[9.5px] ${
                      i === 0 ? 'bg-brand/20 text-cocoa-dark' : 'bg-cream-deep text-cocoa/80'
                    } ${p.id === state.myPlayerId ? 'ring-1 ring-brand' : ''}`}
                    title={`토큰 ${p.tokens}개 · 누적 ${p.totalScoreSum ?? 0}점`}
                  >
                    {i + 1}. {nameOf(p.id)} <b>🍽{p.tokens}</b>
                    <span className="hidden sm:inline"> · {p.totalScoreSum ?? 0}점</span>
                  </span>
                ))}
              </div>
            </div>
          </div>
        )}

        <div className="mt-2 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
          {state.scoring.map((r) => {
            const p = state.players[r.playerId]
            const winner = state.setWinners.includes(r.playerId)
            const bombCount = p.tray.filter((t) => t.attached.includes('msg-bomb')).length
            return (
              <div
                key={r.playerId}
                className={`relative min-w-0 rounded-2xl border-2 p-2 ${
                  winner ? 'border-gold bg-gold/15 shadow-[0_0_0_3px_rgba(242,193,78,0.35)]' : 'border-cocoa/20 bg-cream-light/70'
                }`}
              >
                {winner && (
                  <div className="absolute -right-1 -top-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-black text-cocoa-dark shadow">
                    🍽 토큰 +1
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <PlayerAvatar id={p.id} size={24} active={winner} />
                  <span className="font-display text-[12.5px]">{p.name}</span>
                </div>
                <DishCard
                  dishId={r.dishId}
                  faceUp
                  className="mt-1"
                  msgBomb={bombCount}
                  msgPlus={p.msgPlus}
                  onClick={() => setDetail({ dishId: r.dishId, name: p.name })}
                />
                <div className="mt-1.5 space-y-[2px] text-[10.5px]">
                  {r.rows.length === 0 && <div className="text-cocoa/50">재료 없음</div>}
                  {r.rows.map((row, i) => (
                    <div
                      key={`${row.name}-${i}`}
                      className={`flex items-center justify-between rounded px-1 ${
                        row.flavor === 'good' ? 'bg-brand/10' : row.flavor === 'bad' ? 'bg-wine/10' : 'bg-cocoa/5'
                      } ${row.counted ? '' : 'line-through opacity-40'}`}
                    >
                      <span className="font-medium">{row.name}</span>
                      <span className="flex items-center gap-1 font-bold">
                        {row.bombed && (
                          <span className="chip bg-wine text-[8px] text-white" title="MSG 폭발 — 이 재료는 −|점수|×2">
                            💣 −2배
                          </span>
                        )}
                        {row.doubled && <span className="chip bg-gold text-[8px] text-cocoa-dark">×2</span>}
                        <span
                          className={
                            row.bombed || row.flavor === 'bad'
                              ? 'text-wine'
                              : row.flavor === 'good'
                                ? 'text-brand-dark'
                                : 'text-cocoa/60'
                          }
                        >
                          {(row.value > 0 ? '+' : '') + row.value}
                        </span>
                      </span>
                    </div>
                  ))}
                  <div className="mt-1 flex items-center justify-between border-t border-dashed border-cocoa/30 pt-1 text-[10.5px]">
                    <span className="text-cocoa/70">재료 합계</span>
                    <span className="font-bold">{r.afterRecipe}</span>
                  </div>
                  {p.msgPlus > 0 && (
                    <div className="flex items-center justify-between text-[10.5px] text-brand-dark">
                      <span>✨ MSG 추가</span>
                      <span className="font-bold">+{r.bonus}</span>
                    </div>
                  )}
                </div>
                <div className="mt-1.5 flex items-end justify-between rounded-xl bg-cocoa-dark px-2 py-1">
                  <span className="text-[10px] font-bold text-cream/60">최종 점수</span>
                  <span className="font-display text-[20px] leading-none text-gold">{r.total}</span>
                </div>
                <div className="mt-1 flex gap-1 text-[9px] text-cocoa/60">
                  <span className="chip bg-cocoa/10">궁합 {r.goodCount}</span>
                  <span className="chip bg-cocoa/10">나쁜 {r.badCount}</span>
                  <span className="chip bg-cocoa/10">무관 {r.unmatchedCount}</span>
                </div>
              </div>
            )
          })}
        </div>
        <p className="mt-2 text-[10.5px] text-cocoa/60">
          동점이면 궁합이 좋은 재료가 더 많은 플레이어가 승리합니다. 요리 카드를 누르면 궁합표를 크게 볼 수 있어요. 사용된 요리
          4장은 게임에서 제외되고, 모든 재료·아이템 카드는 더미로 돌아가 다음 세트를 준비합니다.
        </p>
        <DishDetailModal
          dishId={detail?.dishId ?? null}
          ownerName={detail?.name}
          onClose={() => setDetail(null)}
        />
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 게임 종료                                                          */
/* ------------------------------------------------------------------ */

export function GameOverOverlay() {
  const state = useGameState()
  const client = useClient()
  if (state.stage !== 'game-over' || !state.finalRanking) return null
  const champ = state.players[state.finalRanking[0].playerId]
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-cocoa-dark/90 p-3 backdrop-blur">
      <div className="anim-pop w-full max-w-2xl rounded-3xl border-[3px] border-cocoa-dark bg-paper p-4 shadow-2xl">
        <div className="text-center">
          <div className="text-[13px] font-bold tracking-[0.3em] text-brand-dark">FINAL RESULT</div>
          <h2 className="font-display text-[26px] text-cocoa-dark">
            👑 {champ.name} 우승!
          </h2>
          <p className="text-[12px] text-cocoa/70">
            {champ.isHuman ? '최고의 요리사는 바로 당신입니다. 축하합니다!' : `${champ.name}의 요리가 심사위원의 마음을 사로잡았습니다.`}
          </p>
        </div>
        <div className="mt-3 space-y-1.5">
          {state.finalRanking.map((row, i) => {
            const p = state.players[row.playerId]
            return (
              <div
                key={row.playerId}
                className={`flex items-center gap-2 rounded-xl border-2 px-2 py-1.5 ${
                  i === 0 ? 'border-gold bg-gold/15' : 'border-cocoa/15 bg-cream-light/60'
                }`}
              >
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full font-display text-[11px] font-black ${
                    i === 0 ? 'bg-gold text-cocoa-dark' : i === 1 ? 'bg-[#dfe3e6] text-cocoa-dark' : i === 2 ? 'bg-[#e6c39a] text-cocoa-dark' : 'bg-cocoa/15 text-cocoa/70'
                  }`}
                >
                  {i + 1}
                </span>
                <PlayerAvatar id={p.id} size={30} active={i === 0} />
                <span className="font-display text-[13px]">{p.name}</span>
                <span className="text-[10px] text-cocoa/50">{p.title}</span>
                <div className="ml-auto flex items-center gap-2 text-[11px] font-bold">
                  <span className="chip bg-cream-deep">토큰 {row.tokens}</span>
                  <span className="chip bg-cocoa/10">누적 {row.total}점</span>
                </div>
              </div>
            )
          })}
        </div>
        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {!client.isSpectator && (
            <button onClick={() => client.restart()} className="btn btn-primary px-4 py-2 text-[13px]">
              다시 대결
            </button>
          )}
          {client.onExit && (
            <button onClick={() => client.exitToLobby()} className="btn btn-ghost px-4 py-2 text-[13px]">
              로비로 돌아가기
            </button>
          )}
        </div>
        {client.isSpectator && (
          <p className="mt-2 text-center text-[10.5px] text-cocoa/60">
            관전이 끝났습니다. 로비로 돌아가면 다음 게임부터 플레이어로 참가할 수 있어요.
          </p>
        )}
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 엿보기 연출                                                        */
/* ------------------------------------------------------------------ */

export function PeekOverlay() {
  const state = useGameState()
  const client = useClient()
  const peek = state.peek
  if (!peek) return null
  const target = state.players[peek.playerId]
  return (
    <div className="pointer-events-none fixed inset-0 z-40 flex items-center justify-center p-4" onClick={() => client.closePeek()}>
      <div className="anim-pop pointer-events-auto w-full max-w-xs rounded-2xl border-[3px] border-gold bg-paper p-2 shadow-2xl">
        <div className="mb-1 flex items-center gap-1 text-[11px] font-bold text-cocoa/70">
          {peek.kind === 'dish' ? '🕵️ 확인한 요리' : '🥄 미리 본 재료'}
        </div>
        {peek.kind === 'dish' && peek.dishId ? (
          <>
            <DishCard dishId={peek.dishId} faceUp />
            <div className="mt-1 text-center font-display text-[12px] text-cocoa-dark">{target.name}의 요리</div>
          </>
        ) : (
          <div className="flex items-center justify-center gap-2 py-3">
            <IngredientCard name={peek.label} size="xl" />
          </div>
        )}
        <button onClick={() => client.closePeek()} className="btn btn-ghost mt-1 w-full !rounded-lg py-1 text-[11px]">
          확인
        </button>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 커피의 여유: 교환 상대의 재료 선택                                  */
/* ------------------------------------------------------------------ */

export function TradeRequestOverlay() {
  const state = useGameState()
  const client = useClient()
  const pending = state.pending
  if (!pending || pending.kind !== 'coffee-break' || pending.step !== 'target-give') return null
  if (pending.targetId !== state.myPlayerId || pending.actorId === state.myPlayerId) return null
  const actor = state.players[pending.actorId]
  const me = state.players[state.myPlayerId]
  const offered = actor?.tray.find((t) => t.uid === pending.ownUid)
  return (
    <div className="fixed inset-0 z-[45] flex items-end justify-center bg-cocoa-dark/70 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="anim-pop flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl border-[3px] border-cocoa-dark bg-paper shadow-2xl sm:max-w-lg sm:rounded-3xl">
        <div className="flex items-center gap-1.5 border-b-2 border-cocoa/15 bg-cream-deep/70 px-3 py-2">
          <span className="text-[18px]">☕</span>
          <div className="font-display text-[15px] text-cocoa-dark">커피의 여유</div>
          <span className="chip ml-auto bg-gold text-[10px] text-cocoa-dark">재료 1:1 교환</span>
        </div>
        <div className="thin-scroll flex-1 overflow-y-auto px-3 py-2.5">
          <p className="text-[12.5px] leading-relaxed text-cocoa-dark">
            <b>{actor?.name ?? '상대'}</b>님이 교환을 요청했습니다. <b>내가 줄 재료 1장</b>을 선택하세요.
          </p>
          {offered && (
            <div className="mt-2 flex items-center gap-2 rounded-xl border-2 border-brand/30 bg-cream-light px-2 py-1.5">
              <IngredientCard name={offered.name} size="sm" attached={offered.attached} />
              <div className="text-[11.5px] leading-snug text-cocoa-dark">
                <b>{actor?.name}</b>님이 내놓은 재료
                <div className="font-display text-[13px] text-brand-dark">{offered.name}</div>
              </div>
            </div>
          )}
          <div className="mt-2 text-[11.5px] font-bold text-cocoa/70">내 급식판 — 줄 재료를 고르세요</div>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {me.tray.length === 0 && <div className="text-[11px] text-cocoa/50">교환할 재료가 없습니다.</div>}
            {me.tray.map((t) => (
              <IngredientCard
                key={t.uid}
                name={t.name}
                size="lg"
                attached={t.attached}
                selectable
                onClick={() => client.tradeGive(t.uid)}
              />
            ))}
          </div>
          <p className="mt-2 text-[10px] leading-relaxed text-cocoa/55">
            교환으로 급식판을 떠나는 재료의 궁극의 레시피·MSG 폭발은 함께 소멸합니다. 45초 안에 고르지 않으면 자동으로 가장 불리한
            재료가 나갑니다.
          </p>
        </div>
      </div>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 룰북                                                               */
/* ------------------------------------------------------------------ */

export function RulebookModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="📖 키친 파이터 공식 룰북" wide>
      <div className="space-y-3">
        <section>
          <H>개요</H>
          <p>
            플레이어는 요리사가 되어 하나의 요리를 완성해야 합니다. 웹게임에서는 내 요리 카드를 항상 앞면으로 확인할 수 있지만(눌러서
            크게 보기), 상대의 요리는 공개 시간이 지나면 알 수 없습니다. 정체를 알 수 없는 재료를 가져오거나, 떠넘기고, 아이템으로
            게임을 흔들어 총 3라운드 동안 최고의 요리를 완성하세요.
          </p>
        </section>
        <section>
          <H>구성품</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>요리 카드 20장 · 재료 카드 80장(32종) · 아이템 카드 30장(10종)</li>
            <li>주사위 2개 — 1~6 주사위: 아이템 지급 개수 / 1~8 주사위: 재료 카드 배치 개수</li>
            <li>식기류 토큰</li>
          </ul>
        </section>
        <section>
          <H>게임 준비</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>요리 카드를 섞어 각자 한 장씩 받고, 모두 확인할 수 있도록 공개한 뒤 자기 앞에 놓습니다. (웹게임에서는 내 요리 카드는 계속 앞면으로 보입니다)</li>
            <li>재료 카드와 아이템 카드를 각각 잘 섞어 더미를 만듭니다.</li>
            <li>배정된 요리 1장당 총 3라운드를 진행합니다.</li>
          </ul>
        </section>
        <section>
          <H>라운드 설정</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>두 주사위를 굴립니다. (1~6: 받을 아이템 수 / 1~8: 배치할 재료 수)</li>
            <li>
              (1~8 주사위 값 + 플레이어 수)만큼 재료 더미에서 카드를 뽑아 모두 앞면으로 확인한 뒤, 다시 섞어 테이블 중앙에
              뒷면으로 일렬 배치합니다.
            </li>
            <li>각 플레이어는 1~6 주사위 값만큼 아이템 카드를 받습니다. (내 손패만 공개)</li>
          </ul>
        </section>
        <section>
          <H>라운드 진행</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>무작위로 시작 플레이어를 정하고, 시작 플레이어부터 시계 방향으로 진행합니다.</li>
            <li>
              자기 턴이 되면 배치된 ‘오늘의 식재료’ 중 가장 왼쪽 카드에 대해 <b>앞면을 확인하지 않은 상태</b>로 아래 중 하나를
              결정합니다.
            </li>
            <li>
              <b>A) 내가 가지기</b> — 카드를 앞으로 가져와 모두가 볼 수 있도록 앞면으로 놓습니다.
            </li>
            <li>
              <b>B) 상대에게 주기</b> — 원하는 상대 1명을 지목해 카드를 넘깁니다. 받은 플레이어는 앞면으로 놓습니다.
            </li>
            <li>카드 처리가 끝나면 다음 플레이어로 순서가 넘어가고, ‘오늘의 식재료’가 모두 소진될 때까지 반복합니다.</li>
          </ul>
        </section>
        <section>
          <H>아이템 카드</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>모든 아이템은 <b>자신의 턴에, 재료 카드를 선택하기 전에만</b> 사용할 수 있고 사용 횟수 제한은 없습니다.</li>
            <li>재료 적용 아이템(궁극의 레시피, MSG 폭발)은 재료/요리에 직접 적용되어 유지됩니다.</li>
            <li>
              커피의 여유는 상대를 지목한 뒤 <b>내가 낼 재료</b>를 먼저 고르고, <b>상대가 낼 재료</b>를 고르면 1:1로 맞바뀝니다.
              상대가 AI이거나 45초 안에 고르지 않으면 상대에게 가장 불리한 재료를 자동으로 냅니다.
            </li>
            <li>
              MSG 폭발은 상대 급식판의 <b>조미료 재료 카드 1장</b> 위에 올려둡니다. 그 카드가 폐기·압수·교환으로 급식판을 떠나면
              MSG 폭발도 함께 사라집니다. 상대 급식판에 조미료가 없으면 사용할 수 없습니다.
            </li>
            <li>다른 플레이어의 아이템으로 적용된 재료가 사라지면 아이템도 함께 소멸합니다.</li>
            <li>일회성 아이템은 즉시 효과를 발동하고 아이템 더미로 돌아갑니다.</li>
            <li>점수 가감 아이템(MSG 추가)은 요리 옆에 앞면으로 두고 심사 때 적용합니다.</li>
          </ul>
        </section>
        <section>
          <H>라운드 종료</H>
          <p>
            ‘오늘의 식재료’가 모두 소진되면 라운드 종료. 획득한 재료와 부착 아이템, 요리 옆 MSG 추가 카드는 유지하고, 손에 남은
            아이템과 사용한 일회성 아이템은 모두 회수해 더미에 섞습니다.
          </p>
        </section>
        <section>
          <H>최종 심사 (3라운드 종료 후)</H>
          <table className="mt-1 w-full border-collapse text-[11.5px]">
            <thead>
              <tr className="bg-brand/15">
                <th className="border border-cocoa/20 px-2 py-1 text-left">재료 상태</th>
                <th className="border border-cocoa/20 px-2 py-1 text-left">점수</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-cocoa/20 px-2 py-1">궁합이 좋은 재료 (+표기)</td>
                <td className="border border-cocoa/20 px-2 py-1">요리 카드에 적힌 점수만큼 추가</td>
              </tr>
              <tr>
                <td className="border border-cocoa/20 px-2 py-1">궁합이 나쁜 재료 (−5)</td>
                <td className="border border-cocoa/20 px-2 py-1">−5점</td>
              </tr>
              <tr>
                <td className="border border-cocoa/20 px-2 py-1">궁합에 없는 재료</td>
                <td className="border border-cocoa/20 px-2 py-1">재료 1장당 −1점</td>
              </tr>
            </tbody>
          </table>
          <p className="mt-1">
            동일한 재료는 1장만 점수에 반영합니다. 궁극의 레시피는 해당 재료의 점수를 2배, MSG 폭발은 붙은 조미료 카드 점수를 무조건
            <b> −|점수|×2</b> (좋은 조미료 +5 → −10, 무관 재료 −1 → −2), MSG 추가는 +3점입니다.
          </p>
        </section>
        <section>
          <H>라운드 승자 · 게임 초기화 · 최종 우승</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>총점이 가장 높은 플레이어가 승리하며 식기류 토큰 1개를 획득합니다. 동점이면 궁합이 좋은 재료가 더 많은 쪽이 승리.</li>
            <li>사용된 요리 4장은 게임에서 제외하고, 모든 재료·아이템 카드를 더미로 되돌려 다음 세트를 시작합니다.</li>
            <li>모든 플레이어가 요리 카드 3장을 완료하면 게임 종료, 토큰을 가장 많이 가진 플레이어가 최종 우승입니다.</li>
          </ul>
        </section>
        <section>
          <H>이 웹게임에서의 진행</H>
          <ul className="ml-4 list-disc space-y-0.5">
            <li>총 3세트 × 세트당 3라운드, 4인(나 + AI 3명)으로 진행합니다.</li>
            <li>세트 시작 시 10초 동안 모두의 요리가 공개됩니다. 이후 내 요리는 항상 앞면으로 확인·확대할 수 있고, 상대 요리는 기억과 추리로 맞혀야 합니다. 요리 도감에서 20종 요리의 궁합표는 언제든 확인 가능합니다.</li>
            <li>AI는 초반 공개 때 본 요리를 확률적으로 기억하고, 라운드가 지나면 일부를 잊으며, 공개된 재료를 보고 추리를 보정합니다.</li>
            <li>발주 오류는 ‘궁합과 무관한 재료 더미’에서 무작위 1장을 받는 것으로 구현했습니다.</li>
          </ul>
        </section>
      </div>
    </Modal>
  )
}

function H({ children }: { children: ReactNode }) {
  return (
    <h3 className="mb-1 border-l-4 border-brand pl-2 font-display text-[14px] text-cocoa-dark">{children}</h3>
  )
}

/* ------------------------------------------------------------------ */
/* 요리 도감                                                          */
/* ------------------------------------------------------------------ */

export function CookbookModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [detail, setDetail] = useState<string | null>(null)
  return (
    <>
      <Modal open={open} onClose={onClose} title="🍲 요리 도감 — 궁합표" wide>
        <p className="mb-2 text-[11px] text-cocoa/70">
          모든 요리 카드의 궁합 점수입니다. 상대가 가져간 재료와 내 급식판을 보며 어떤 요리인지 추리해 보세요. (궁합에 없는 재료는
          −1점) 요리를 누르면 크게 볼 수 있어요.
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {DISHES.map((d) => (
            <div key={d.id} className="rounded-xl border-2 border-cocoa/15 bg-cream-light/70 p-1.5">
              <button
                type="button"
                onClick={() => setDetail(d.id)}
                className="flex w-full items-center gap-1.5 rounded-lg text-left transition hover:bg-cream"
                title={`${d.name} 크게 보기`}
              >
                <img src={dishImage(d.id)} alt={d.name} className="h-9 w-14 shrink-0 rounded object-cover ring-1 ring-cocoa/20" />
                <span className="truncate font-display text-[13px]">{d.name}</span>
                <span className="ml-auto shrink-0 text-[10px] text-cocoa/40">🔍</span>
              </button>
              <div className="mt-1 flex flex-wrap gap-1">
                {Object.entries(d.harmony).map(([name, v]) => (
                  <span key={name} className="chip bg-brand/12 text-[9px] text-cocoa-dark">
                    {name} <b className="text-brand-dark">+{v}</b>
                  </span>
                ))}
                <span className="chip bg-wine/10 text-[9px] text-wine">{d.bad} −5</span>
              </div>
            </div>
          ))}
        </div>
      </Modal>
      <DishDetailModal dishId={detail} onClose={() => setDetail(null)} />
    </>
  )
}

/* ------------------------------------------------------------------ */
/* 로그                                                               */
/* ------------------------------------------------------------------ */

export function LogDrawer({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Modal open={open} onClose={onClose} title="📜 게임 로그">
      <LogList />
    </Modal>
  )
}

export function LogList({ className = '' }: { className?: string }) {
  const state = useGameState()
  return (
    <div className={`space-y-1 ${className}`}>
      {[...state.log].reverse().map((l) => (
        <div
          key={l.id}
          className={`rounded-md px-1.5 py-1 text-[10.5px] leading-snug ${
            l.tone === 'good'
              ? 'bg-brand/12 text-cocoa-dark'
              : l.tone === 'bad'
                ? 'bg-wine/10 text-wine-dark'
                : l.tone === 'item'
                  ? 'bg-gold/20 text-cocoa-dark'
                  : l.tone === 'score'
                    ? 'bg-cocoa-dark text-cream'
                    : 'bg-cream-deep/60 text-cocoa/80'
          }`}
        >
          <span className="mr-1 text-[9px] font-bold opacity-50">{l.round}</span>
          {l.text}
        </div>
      ))}
    </div>
  )
}
