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

      <div className="thin-scroll mt-2 flex min-h-[104px] items-center gap-1.5 overflow-x-auto pb-1.5">
        {rowCount === 0 && (
          <div className="flex h-[96px] w-full items-center justify-center rounded-xl border border-dashed border-cream/30 text-[12px] text-cream/50">
            {state.stage === 'round-end' ? '라운드 종료 — 정리 중…' : '식재료가 모두 소진되었습니다'}
          </div>
        )}
        {state.centerRow.map((card, i) => {
          const first = i === 0
          const showFace = card.faceUp || (card.seenByHuman && state.stage !== 'round-shuffle')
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
                  disabled={!pickRow || card.seenByHuman}
                  className={`card-back flex h-[74px] w-[54px] flex-col items-center justify-center rounded-lg border-2 border-[#8d3a10] bg-gradient-to-b from-[#f6a45c] via-[#e57324] to-[#c2541a] shadow-[0_3px_8px_rgba(0,0,0,0.4)] ${
                    first ? 'ring-2 ring-gold' : ''
                  } ${pickRow && !card.seenByHuman ? 'cursor-pointer ring-2 ring-white/70' : ''}`}
                >
                  <span className="font-display text-[15px] text-white/85">{i + 1}</span>
                  {card.seenByHuman && <span className="text-[7px] text-white/80">👁 확인</span>}
                  {pickRow && !card.seenByHuman && <span className="text-[7px] text-white/90">고르기</span>}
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
              {pending.kind === 'msg-bomb' && 'MSG를 폭발시킬 상대를 고르세요'}
              {pending.kind === 'food-critic' && '요리를 확인할 상대를 고르세요'}
              {pending.kind === 'hygiene-inspection' && '검사할 상대를 고르세요'}
              {pending.kind === 'expired-dispose' && '재료를 폐기할 상대를 고르세요'}
              {pending.kind === 'market-research' && pending.step === 'target' && '재료를 빼앗을 상대를 고르세요'}
              {pending.kind === 'market-research' && pending.step === 'target-material' && '가져올 재료를 고르세요'}
              {pending.kind === 'coffee-break' && pending.step === 'target' && '교환할 상대를 고르세요'}
              {pending.kind === 'coffee-break' && pending.step === 'own-material' && '내놓을 재료를 고르세요'}
              {pending.kind === 'coffee-break' && pending.step === 'target-material' && '받을 재료를 고르세요'}
              {pending.kind === 'tasting-spoon' && '미리 볼 카드를 고르세요'}
            </span>
            <button onClick={client.cancel} className="btn btn-ghost ml-auto !rounded-lg !px-2 !py-0.5 text-[11px]">
              취소
            </button>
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
