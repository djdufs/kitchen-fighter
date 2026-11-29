import { useClient, useGameState } from '../game/store'
import { IngredientCard } from './cards'
import { DishCard } from './cards'
import { PlayerAvatar, TokenBadge } from './PlayerAvatar'

export function SpeechBubble({ text, align = 'left' }: { text: string; align?: 'left' | 'right' }) {
  return (
    <div
      className={`anim-bubble pointer-events-none absolute -top-1 z-10 max-w-[190px] ${
        align === 'left' ? 'left-0' : 'right-0'
      } -translate-y-full rounded-2xl rounded-bl-sm border-2 border-cocoa/25 bg-white/95 px-2 py-1 text-[11px] font-medium leading-snug text-cocoa-dark shadow-md`}
    >
      {text}
      <span className="absolute -bottom-[7px] left-3 h-2.5 w-2.5 rotate-45 border-b-2 border-r-2 border-cocoa/25 bg-white/95" />
    </div>
  )
}

export function OpponentPanel({ id }: { id: number }) {
  const state = useGameState()
  const client = useClient()
  const p = state.players[id]
  const pending = state.pending
  const pickTarget = pending?.step === 'target'
  const pickMaterial = pending?.step === 'target-material' && pending.targetId === id
  const active = state.turnPlayerId === id
  const known = (p.dishKnownByHuman && p.dishId) || (state.dishesRevealed && p.dishId)
  const value = numberOrNull(p.tray.length)

  return (
    <div
      onClick={pickTarget ? () => client.pickTarget(id) : undefined}
      className={`relative rounded-2xl border-2 bg-cream-light/85 p-1.5 shadow-[0_2px_6px_rgba(60,31,13,0.18)] transition ${
        pickTarget ? 'cursor-pointer border-gold ring-2 ring-gold/70 ring-pick hover:bg-cream' : 'border-cocoa/20'
      } ${active ? 'border-brand shadow-[0_0_0_3px_rgba(229,115,36,0.28)]' : ''}`}
    >
      {p.speech && <SpeechBubble text={p.speech.text} align="left" />}

      <div className="flex items-center gap-1">
        <PlayerAvatar id={id} size={30} active={active} />
        <div className="min-w-0 flex-1 leading-tight">
          <div className="truncate font-display text-[12px] text-cocoa-dark">{p.name}</div>
          <div className="truncate text-[9px] text-cocoa/60">{p.title}</div>
        </div>
        <TokenBadge count={p.tokens} />
      </div>

      <div className="mt-1 flex items-start gap-1.5">
        <div className="w-[84px] shrink-0">
          <DishCard
            dishId={p.dishId}
            faceUp={!!known}
            msgBomb={p.msgBomb}
            msgPlus={p.msgPlus}
            label={known ? undefined : '요리'}
          />
        </div>
        <div className="flex min-h-[56px] flex-1 flex-wrap content-start gap-1">
          {p.tray.length === 0 && (
            <div className="flex h-[46px] w-full items-center justify-center rounded-md border border-dashed border-cocoa/25 text-[9px] text-cocoa/40">
              급식판 비어 있음
            </div>
          )}
          {p.tray.map((entry) => (
            <IngredientCard
              key={entry.uid}
              name={entry.name}
              size="xs"
              attached={entry.attached}
              selectable={pickMaterial}
              onClick={pickMaterial ? () => client.pickTargetMaterial(entry.uid) : undefined}
            />
          ))}
        </div>
      </div>

      <div className="mt-1 flex items-center justify-between text-[9px] font-bold text-cocoa/60">
        <span>🃏 아이템 {p.hand.length}</span>
        <span className="flex gap-1">
          {p.skipNextTurn && <span className="chip bg-wine/15 text-wine">위생검사 휴식</span>}
          <span className="chip bg-cocoa/10 text-cocoa/70">재료 {value}</span>
        </span>
      </div>
    </div>
  )
}

function numberOrNull(n: number) {
  return n === null ? 0 : n
}
