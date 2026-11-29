import { useGameState } from '../game/store'
import { avatarImage } from '../game/assets'
import { PlateIcon } from './icons'

export function PlayerAvatar({
  id,
  size = 40,
  active,
  dim,
}: {
  id: number
  size?: number
  active?: boolean
  dim?: boolean
}) {
  const state = useGameState()
  const player = state.players[id]
  const avatar = avatarImage(player?.avatar ?? 'ultimate-recipe') || avatarImage('ultimate-recipe')
  return (
    <div
      className={`relative shrink-0 overflow-hidden rounded-full border-[2.5px] bg-cream-light shadow ${
        active ? 'border-gold ring-2 ring-gold/60' : 'border-cocoa/40'
      } ${dim ? 'opacity-60' : ''}`}
      style={{ width: size, height: size }}
    >
      <img src={avatar} alt={player?.name ?? '셰프'} className="h-full w-full object-cover" />
      {player?.controller === 'ai' && (
        <span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-cocoa-dark px-0.5 text-[6px] font-black text-cream">
          AI
        </span>
      )}
    </div>
  )
}

export function TokenBadge({ count, className = '' }: { count: number; className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 rounded-full border border-[#b9852a] bg-gradient-to-b from-[#ffe08a] to-[#eab53f] px-1.5 text-[10px] font-black leading-[17px] text-[#5b3219] shadow ${className}`}
      title={`식기류 토큰 ${count}개`}
    >
      <PlateIcon size={11} className="shrink-0" /> {count}
    </span>
  )
}
