import { SETS_PER_GAME } from '../data/gameData'
import { useGameState } from '../game/store'
import { ChefHat, VeggieBand } from './mascot'
import { PlayerAvatar, TokenBadge } from './PlayerAvatar'
import { BookIcon, BowlIcon, ScrollIcon } from './icons'

export function Header({
  onRulebook,
  onCookbook,
  onLog,
}: {
  onRulebook: () => void
  onCookbook: () => void
  onLog: () => void
}) {
  const state = useGameState()
  return (
    <header className="relative z-20 border-b-[3px] border-cocoa-dark/80 bg-gradient-to-b from-[#63381c] to-[#4a2410] shadow-lg">
      <VeggieBand className="absolute inset-x-0 top-0 h-3 opacity-40" />
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center gap-x-2 gap-y-1 px-2 py-1.5 sm:gap-4 sm:px-4 sm:py-2">
        <div className="flex items-center gap-1.5">
          <ChefHat size={30} className="anim-float drop-shadow" />
          <div className="leading-none">
            <div className="logo-text whitespace-nowrap text-[18px] leading-none sm:text-[24px]">키친 파이터</div>
            <div className="mt-0.5 hidden text-[9px] font-bold tracking-[0.2em] text-cream/60 sm:block">
              BEST COOK SHOWDOWN
            </div>
          </div>
        </div>

        <div className="ml-0 flex shrink-0 items-center gap-1.5 rounded-xl border border-cream/20 bg-black/25 px-1.5 py-0.5 sm:ml-1 sm:px-2 sm:py-1">
          <span className="chip bg-brand text-white">세트 {state.setIndex + 1}/{SETS_PER_GAME}</span>
          <span className="chip bg-cream/85 text-cocoa-dark">라운드 {state.roundIndex + 1}/3</span>
          <span className="chip hidden bg-cream/15 text-cream/80 lg:inline-flex">
            식재료 {state.ingredientDeckCount} · 아이템 {state.itemDeckCount}
          </span>
        </div>

        <div className="ml-auto hidden items-center gap-1 md:flex">
          {state.players.map((p) => (
            <div
              key={p.id}
              className={`flex items-center gap-1 rounded-full border px-1 py-[3px] pr-1.5 transition ${
                state.turnPlayerId === p.id
                  ? 'border-gold bg-gold/25 shadow-[0_0_10px_rgba(242,193,78,0.5)]'
                  : 'border-cream/15 bg-black/20'
              }`}
              title={`${p.name} · 토큰 ${p.tokens}`}
            >
              <PlayerAvatar id={p.id} size={22} />
              <span className="hidden text-[10px] font-bold text-cream/90 sm:inline">{p.name.replace(' 셰프', '')}</span>
              <TokenBadge count={p.tokens} className="scale-90" />
            </div>
          ))}
        </div>

        <div className="ml-auto flex items-center gap-1 md:ml-0">
          <button onClick={onRulebook} className="btn btn-ghost !rounded-lg !px-2 !py-1 text-[11px]">
            <BookIcon size={12} /> 룰북
          </button>
          <button onClick={onCookbook} className="btn btn-ghost hidden !rounded-lg !px-2 !py-1 text-[11px] sm:inline-flex">
            <BowlIcon size={12} /> 요리 도감
          </button>
          <button onClick={onLog} className="btn btn-ghost !rounded-lg !px-2 !py-1 text-[11px] lg:hidden">
            <ScrollIcon size={13} />
          </button>
        </div>
      </div>
    </header>
  )
}
