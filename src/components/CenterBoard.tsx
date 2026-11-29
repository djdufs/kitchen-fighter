import { useEffect, useState } from 'react'
import { useClient, useGameState } from '../game/store'
import { ingImage } from '../game/assets'
import { PlayerAvatar } from './PlayerAvatar'
import { FlameIcon, GiftIcon, PlateIcon } from './icons'

const PIPS: Record<number, [number, number][]> = {
  1: [[50, 50]],
  2: [
    [30, 30],
    [70, 70],
  ],
  3: [
    [28, 28],
    [50, 50],
    [72, 72],
  ],
  4: [
    [30, 30],
    [70, 30],
    [30, 70],
    [70, 70],
  ],
  5: [
    [30, 30],
    [70, 30],
    [50, 50],
    [30, 70],
    [70, 70],
  ],
  6: [
    [30, 26],
    [70, 26],
    [30, 50],
    [70, 50],
    [30, 74],
    [70, 74],
  ],
  7: [
    [28, 26],
    [72, 26],
    [50, 50],
    [28, 74],
    [72, 74],
    [28, 50],
    [72, 50],
  ],
  8: [
    [28, 22],
    [72, 22],
    [28, 46],
    [72, 46],
    [28, 70],
    [72, 70],
    [50, 34],
    [50, 58],
  ],
}

export function Dice({ value, sides, rolling }: { value: number; sides: number; rolling?: boolean }) {
  const [face, setFace] = useState(value)
  useEffect(() => {
    if (!rolling) {
      setFace(value)
      return
    }
    const t = setInterval(() => setFace(1 + Math.floor(Math.random() * sides)), 90)
    return () => clearInterval(t)
  }, [rolling, value, sides])

  const pips = PIPS[Math.max(1, Math.min(sides, face))] ?? PIPS[1]
  return (
    <div
      className={`relative flex h-11 w-11 flex-col items-center justify-center rounded-xl border-2 shadow-[0_3px_0_rgba(0,0,0,0.25)] ${
        sides === 8 ? 'border-[#8d3a10] bg-gradient-to-b from-[#fbe4c4] to-[#f0c08c]' : 'border-cocoa/70 bg-gradient-to-b from-white to-[#eee4d1]'
      } ${rolling ? 'anim-shake' : ''}`}
      title={`D${sides}`}
    >
      <svg viewBox="0 0 100 100" className="h-7 w-7">
        {pips.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r={sides === 8 ? 9 : 10} fill={sides === 8 ? '#8d3a10' : '#3c1f0d'} />
        ))}
      </svg>
      <span className="absolute -bottom-1 right-1 rounded bg-cocoa-dark px-1 text-[7px] font-bold text-cream">D{sides}</span>
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 턴 순서 바 (Turn Order Queue)                                       */
/* ------------------------------------------------------------------ */

export function TurnOrderBar() {
  const state = useGameState()
  if (state.stage !== 'turn' || state.turnPlayerId === null) return null

  const order = state.turnOrder.length ? state.turnOrder : state.players.map((p) => p.id)
  const len = order.length
  if (len === 0) return null
  const start = ((state.turnIdx % len) + len) % len
  const remaining = state.centerRow.length

  // 현재 차례부터 시계 방향 순서 + 실제로 카드를 받게 될 순번
  let cardNo = 0
  const rows = Array.from({ length: len }, (_, i) => {
    const id = order[(start + i) % len]
    const player = state.players[id]
    const skip = player.skipNextTurn
    let assigned = 0
    if (!skip && cardNo < remaining) {
      cardNo += 1
      assigned = cardNo
    }
    return { id, player, skip, position: i, cardNo: assigned }
  })

  const myIdx = rows.findIndex((r) => r.id === state.myPlayerId)
  const myRow = myIdx >= 0 ? rows[myIdx] : null
  let myLabel = ''
  if (!myRow) myLabel = state.myPlayerId < 0 ? '관전 중' : ''
  else if (myIdx === 0) myLabel = '지금 내 차례!'
  else if (myRow.skip) myLabel = '이번 순서는 건너뜀 · 다음 바퀴에 내 차례'
  else {
    const turnsBefore = rows.slice(1, myIdx).filter((r) => !r.skip).length
    myLabel = turnsBefore === 0 ? '바로 다음 내 차례' : `${turnsBefore}턴 뒤 내 차례`
  }

  return (
    <div className="mt-2 rounded-xl border border-cream/20 bg-black/25 px-1.5 py-1.5">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="flex items-center gap-1 text-[10.5px] font-bold text-cream/85">
          <span className="rounded bg-gold px-1 text-[9px] font-black text-cocoa-dark">턴 순서</span>
          <span className="text-cream/55">현재 차례부터 시계 방향</span>
        </span>
        {myLabel && (
          <span
            className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-black ${
              myIdx === 0 ? 'bg-gold text-cocoa-dark' : 'bg-cream/15 text-cream/90'
            }`}
          >
            {myIdx === 0 ? '🔥 ' : ''}
            {myLabel}
          </span>
        )}
      </div>

      <div className="mt-1 flex flex-wrap items-stretch gap-1 pb-0.5">
        {rows.map((r, i) => {
          const current = i === 0
          const isMe = r.id === state.myPlayerId
          return (
            <div
              key={r.id}
              title={`${r.player.name}${r.skip ? ' — 긴급위생검사 적발로 다음 턴 1회 쉼' : ''}`}
              className={`flex min-w-0 items-center gap-1 rounded-lg border px-1.5 py-1 ${
                current
                  ? 'border-gold bg-gold/25 text-cream shadow-[0_0_0_2px_rgba(242,193,78,0.25)]'
                  : isMe
                    ? 'border-brand/70 bg-brand/20 text-cream'
                    : 'border-cream/20 bg-cream/10 text-cream/85'
              } ${r.skip ? 'opacity-60' : ''}`}
            >
              <PlayerAvatar id={r.id} size={18} active={current} />
              <span className={`max-w-[58px] truncate text-[10.5px] font-bold sm:max-w-[76px] ${r.skip ? 'line-through' : ''}`}>
                {isMe ? '나' : r.player.name}
              </span>
              {current && <span className="rounded bg-gold px-1 text-[8px] font-black leading-4 text-cocoa-dark">NOW</span>}
              {r.skip && (
                <span className="whitespace-nowrap rounded bg-wine px-1 text-[8px] font-black leading-4 text-white">🚫 1턴 쉼</span>
              )}
              {!r.skip && r.cardNo > 0 && (
                <span
                  className="whitespace-nowrap rounded bg-cream/90 px-1 text-[8px] font-black leading-4 text-cocoa-dark"
                  title={`남은 식재료 ${remaining}장 중 ${r.cardNo}번째로 카드를 받습니다`}
                >
                  🍽 {r.cardNo}
                </span>
              )}
              {!r.skip && r.cardNo === 0 && remaining > 0 && (
                <span className="whitespace-nowrap text-[8px] text-cream/45" title="이번 라운드 남은 재료로는 카드를 받지 않습니다">
                  카드 없음
                </span>
              )}
            </div>
          )
        })}
        {remaining === 0 && (
          <span className="flex items-center px-1 text-[9px] text-cream/45">남은 식재료 없음 — 라운드 종료</span>
        )}
      </div>
    </div>
  )
}

export function CenterBoard() {
  const state = useGameState()
  const client = useClient()
  const [giveMenu, setGiveMenu] = useState(false)
  const myTurn = state.turnPlayerId === state.myPlayerId
  const canAct = myTurn && state.turnStage === 'item' && !state.pending && state.stage === 'turn'
  const pending = state.pending
  const pickRow = pending?.kind === 'tasting-spoon'

  useEffect(() => {
    if (!canAct) setGiveMenu(false)
  }, [canAct])

  const rowCount = state.centerRow.length
  const turnPlayer = state.turnPlayerId !== null ? state.players[state.turnPlayerId] : null

  return (
    <section className="wood relative rounded-2xl border-2 border-[#3c1f0d]/60 p-2.5 shadow-[0_6px_18px_rgba(60,31,13,0.35)] sm:p-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-baseline gap-1.5">
          <h2 className="font-display text-[15px] text-cream drop-shadow-sm sm:text-[17px]">오늘의 식재료</h2>
          <span className="chip bg-cream/90 text-cocoa-dark">남은 {rowCount}장</span>
        </div>

        <div className="ml-auto flex items-center gap-2 rounded-xl border border-cream/20 bg-black/25 px-2 py-1">
          <Dice value={state.dice.d8} sides={8} rolling={state.dice.rolling} />
          <Dice value={state.dice.d6} sides={6} rolling={state.dice.rolling} />
          <div className="hidden text-[10px] font-bold leading-tight text-cream/80 sm:block">
            <div>재료 {state.dice.d8 + 4}장</div>
            <div>아이템 {state.dice.d6}장</div>
          </div>
        </div>
      </div>

      <TurnOrderBar />

      <div data-center-row className="thin-scroll mt-2 flex min-h-[104px] items-center gap-1.5 overflow-x-auto pb-1.5">
        {rowCount === 0 && (
          <div className="flex h-[96px] w-full items-center justify-center rounded-xl border border-dashed border-cream/30 text-[12px] text-cream/50">
            {state.stage === 'round-end' ? '라운드 종료 — 정리 중…' : '식재료가 모두 소진되었습니다'}
          </div>
        )}
        {state.centerRow.map((card, i) => {
          const first = i === 0
          // 엿보기(맛보기 스푼)는 peek 모달에서만 보여준다 — 보드 위 카드는 계속 뒷면
          const showFace = card.faceUp
          return (
            <div key={card.uid} className="anim-deal relative shrink-0" style={{ animationDelay: `${Math.min(i * 40, 320)}ms` }}>
              {first && state.stage === 'turn' && (
                <div className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full whitespace-nowrap rounded bg-gold px-1 text-[8px] font-black text-cocoa-dark shadow">
                  NEXT
                </div>
              )}
              {showFace ? (
                <div
                  className={`w-[54px] overflow-hidden rounded-lg border-2 border-brand bg-cream-light shadow-[0_3px_8px_rgba(0,0,0,0.35)] ${
                    first ? 'ring-2 ring-gold' : ''
                  }`}
                >
                  <img src={ingImage(card.name)} alt={card.name} className="aspect-square w-full object-cover" />
                  <div className="bg-brand text-center font-display text-[8px] leading-[13px] text-white">{card.name}</div>
                </div>
              ) : (
                <button
                  onClick={pickRow ? () => client.pickRowCard(card.uid) : undefined}
                  disabled={!pickRow}
                  className={`card-back flex h-[74px] w-[54px] flex-col items-center justify-center rounded-lg border-2 border-[#8d3a10] bg-gradient-to-b from-[#f6a45c] via-[#e57324] to-[#c2541a] shadow-[0_3px_8px_rgba(0,0,0,0.4)] ${
                    first ? 'ring-2 ring-gold' : ''
                  } ${pickRow ? 'cursor-pointer ring-2 ring-white/70' : ''}`}
                >
                  <span className="font-display text-[15px] text-white/85">{i + 1}</span>
                  {pickRow && <span className="text-[7px] text-white/90">고르기</span>}
                </button>
              )}
            </div>
          )
        })}
      </div>

      {/* 턴 표시 + 액션 */}
      <div className="mt-1 rounded-xl border border-cream/15 bg-black/25 p-1.5">
        {pending ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="chip bg-gold text-cocoa-dark">아이템 사용</span>
            <span className="text-[12px] font-bold text-cream">
              {pending.kind === 'ultimate-recipe' && '내 급식판에서 점수를 2배로 만들 재료를 고르세요'}
              {pending.kind === 'msg-bomb' && pending.step === 'target' && 'MSG를 폭발시킬 상대를 고르세요'}
              {pending.kind === 'msg-bomb' && pending.step === 'target-material' && '폭발시킬 상대의 조미료 재료를 고르세요'}
              {pending.kind === 'food-critic' && '요리를 확인할 상대를 고르세요'}
              {pending.kind === 'hygiene-inspection' && '검사할 상대를 고르세요'}
              {pending.kind === 'expired-dispose' && '재료를 폐기할 상대를 고르세요'}
              {pending.kind === 'market-research' && pending.step === 'target' && '재료를 빼앗을 상대를 고르세요'}
              {pending.kind === 'market-research' && pending.step === 'target-material' && '가져올 재료를 고르세요'}
              {pending.kind === 'coffee-break' && pending.step === 'target' && '교환할 상대를 고르세요'}
              {pending.kind === 'coffee-break' && pending.step === 'own-material' && '내놓을 재료를 고르세요'}
              {pending.kind === 'coffee-break' && pending.step === 'target-give' &&
                (pending.actorId === state.myPlayerId
                  ? `${state.players[pending.targetId ?? 0]?.name ?? '상대'}님의 선택을 기다리는 중…`
                  : '커피의 여유 — 교환할 재료를 고르는 중')}
              {pending.kind === 'tasting-spoon' && '미리 볼 카드를 고르세요'}
            </span>
            {pending.step !== 'target-give' && (
              <button onClick={() => client.cancel()} className="btn btn-ghost ml-auto !rounded-lg !px-2 !py-0.5 text-[11px]">
                취소
              </button>
            )}
          </div>
        ) : myTurn ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="flex items-center gap-1 rounded-lg bg-brand px-1.5 py-0.5 text-[11px] font-black text-white shadow">
              <FlameIcon size={12} /> 내 차례
            </span>
            <span className="text-[10px] text-cream/70">아이템은 재료 선택 전에 자유롭게</span>
            <div className="ml-auto flex flex-wrap items-center gap-1.5">
              <button onClick={() => client.take()} disabled={!canAct} className="btn btn-gold !rounded-lg px-2.5 py-1 text-[12px]">
                <PlateIcon size={13} /> 내가 가지기
              </button>
              <button
                onClick={() => setGiveMenu((v) => !v)}
                disabled={!canAct}
                className="btn btn-wine !rounded-lg px-2.5 py-1 text-[12px]"
              >
                <GiftIcon size={13} /> 상대에게 주기
              </button>
            </div>
            {giveMenu && canAct && (
              <div className="anim-pop flex w-full flex-wrap items-center gap-1.5 pt-1">
                <span className="text-[10px] text-cream/70">누구에게?</span>
                {state.players
                  .filter((p) => p.id !== state.myPlayerId)
                  .map((p) => (
                    <button
                      key={p.id}
                      onClick={() => {
                        setGiveMenu(false)
                        client.give(p.id)
                      }}
                      className="btn btn-ghost !rounded-lg !px-2 !py-0.5 text-[11px]"
                    >
                      <PlayerAvatar id={p.id} size={18} /> {p.name}
                    </button>
                  ))}
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-1.5">
            {turnPlayer && <PlayerAvatar id={turnPlayer.id} size={22} />}
            <span className="text-[12px] font-bold text-cream/90">
              {turnPlayer ? `${turnPlayer.name}의 차례` : '잠시만요…'}
            </span>
            <span className="text-[10px] text-cream/50">
              {state.stage === 'round-roll' && '주사위 굴리는 중'}
              {state.stage === 'round-reveal' && '식재료 공개'}
              {state.stage === 'round-shuffle' && '셔플 중'}
              {state.stage === 'round-end' && '라운드 정리'}
            </span>
            <span className="ml-auto text-[10px] text-cream/50">
              {state.turnPlayerId !== null ? `턴 ${state.turnCount}` : ''}
            </span>
          </div>
        )}
      </div>
    </section>
  )
}
