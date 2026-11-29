import type { ReactNode } from 'react'
import { ITEM_BY_ID, type ItemKind } from '../data/gameData'
import { avatarImage, dishImage, ingImage, itemImage } from '../game/assets'
import { ChefHat } from './mascot'

/* ------------------------------------------------------------------ */
/* 재료 카드                                                          */
/* ------------------------------------------------------------------ */

const ING_SIZES = {
  xs: { box: 'w-9', text: 'text-[6.5px]', pad: 'py-[1px]' },
  sm: { box: 'w-11', text: 'text-[8px]', pad: 'py-[1px]' },
  md: { box: 'w-14', text: 'text-[9.5px]', pad: 'py-0.5' },
  lg: { box: 'w-[68px]', text: 'text-[11px]', pad: 'py-1' },
  xl: { box: 'w-24', text: 'text-[13px]', pad: 'py-1' },
} as const

export function IngredientCard({
  name,
  size = 'md',
  attached = [],
  onClick,
  selectable,
  dim,
  className = '',
  showBadge = true,
  title,
}: {
  name: string
  size?: keyof typeof ING_SIZES
  attached?: ItemKind[]
  onClick?: () => void
  selectable?: boolean
  dim?: boolean
  className?: string
  showBadge?: boolean
  title?: string
}) {
  const s = ING_SIZES[size]
  const Tag = onClick ? 'button' : 'div'
  return (
    <Tag
      onClick={onClick}
      title={title ?? name}
      className={`group relative ${s.box} shrink-0 overflow-hidden rounded-lg border-2 border-brand/90 bg-cream-light text-left shadow-[0_2px_4px_rgba(60,31,13,0.25)] transition ${
        onClick ? 'hover:-translate-y-0.5 hover:shadow-[0_6px_12px_rgba(60,31,13,0.35)]' : ''
      } ${selectable ? 'cursor-pointer ring-2 ring-gold ring-offset-1 ring-offset-cream' : ''} ${
        dim ? 'opacity-45' : ''
      } ${className}`}
    >
      <img src={ingImage(name)} alt={name} className="block aspect-square w-full object-cover" draggable={false} />
      <div className={`${s.pad} bg-brand text-center font-display leading-tight text-white`}>
        <span className={s.text}>{name}</span>
      </div>
      {showBadge && attached.length > 0 && (
        <div className="absolute right-0 top-0 flex flex-col gap-0.5">
          {attached.map((a, i) => {
            const bomb = a === 'msg-bomb'
            return (
              <span
                key={i}
                className={`rounded-bl-md px-1 text-[8px] font-black leading-[13px] shadow ${
                  bomb ? 'bg-wine text-white' : 'bg-gold text-cocoa-dark'
                }`}
                title={ITEM_BY_ID[a].name}
              >
                {bomb ? '💣' : '×2'}
              </span>
            )
          })}
        </div>
      )}
    </Tag>
  )
}

/* ------------------------------------------------------------------ */
/* 카드 뒷면                                                          */
/* ------------------------------------------------------------------ */

export function CardBack({
  tone = 'brown',
  className = '',
  label,
  small,
}: {
  tone?: 'brown' | 'orange' | 'wine'
  className?: string
  label?: ReactNode
  small?: boolean
}) {
  const tones = {
    brown: 'from-[#7a4726] via-[#5b3219] to-[#452312] border-[#2f1708]',
    orange: 'from-[#f6a45c] via-[#e57324] to-[#c2541a] border-[#8d3a10]',
    wine: 'from-[#d33a41] via-[#b81d24] to-[#8c1219] border-[#6f0d12]',
  }
  return (
    <div
      className={`card-back relative flex flex-col items-center justify-center overflow-hidden rounded-lg border-2 bg-gradient-to-b shadow-[0_3px_8px_rgba(0,0,0,0.3)] ${tones[tone]} ${className}`}
    >
      <div className="pointer-events-none absolute inset-0 opacity-[0.13]">
        <div className="absolute inset-0 bg-[repeating-lineargradient]" />
      </div>
      <ChefHat size={small ? 18 : 30} className="drop-shadow" />
      {!small && (
        <div className="mt-0.5 font-display text-[8px] leading-tight tracking-wide text-white/70">
          KITCHEN
        </div>
      )}
      {label && <div className="relative mt-1 text-center">{label}</div>}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 요리 카드                                                          */
/* ------------------------------------------------------------------ */

export function DishCard({
  dishId,
  faceUp,
  className = '',
  msgBomb = 0,
  msgPlus = 0,
  label,
  onClick,
}: {
  dishId: string | null
  faceUp: boolean
  className?: string
  msgBomb?: number
  msgPlus?: number
  label?: string
  onClick?: () => void
}) {
  return (
    <div className={`relative ${className}`}>
      {faceUp && dishId ? (
        <img
          src={dishImage(dishId)}
          alt="요리 카드"
          className="block w-full max-w-full rounded-lg border-2 border-cocoa/40 shadow-[0_4px_10px_rgba(60,31,13,0.35)]"
          draggable={false}
        />
      ) : (
        <CardBack
          tone="brown"
          className="aspect-[1.49/1] w-full"
          label={
            label ? <span className="font-display text-[9px] text-white/80">{label}</span> : undefined
          }
        />
      )}
      <div className="absolute -right-1 -top-1 flex flex-col gap-0.5">
        {msgBomb > 0 && (
          <span className="rounded-md bg-wine px-1 text-[8px] font-black leading-4 text-white shadow" title="MSG 폭발">
            💣×{msgBomb}
          </span>
        )}
        {msgPlus > 0 && (
          <span className="rounded-md bg-gold px-1 text-[8px] font-black leading-4 text-cocoa-dark shadow" title="MSG 추가">
            +{msgPlus * 3}
          </span>
        )}
      </div>
      {onClick && <button onClick={onClick} className="absolute inset-0" aria-label="요리 카드" />}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* 아이템 카드                                                        */
/* ------------------------------------------------------------------ */

const ITEM_SIZES = {
  sm: { box: 'w-[92px]', name: 'text-[10px]', short: 'text-[8px]' },
  md: { box: 'w-[112px]', name: 'text-[11.5px]', short: 'text-[9px]' },
  lg: { box: 'w-[150px]', name: 'text-[14px]', short: 'text-[11px]' },
} as const

export function ItemCard({
  kind,
  size = 'md',
  onClick,
  disabled,
  selectable,
  className = '',
  count,
}: {
  kind: ItemKind
  size?: keyof typeof ITEM_SIZES
  onClick?: () => void
  disabled?: boolean
  selectable?: boolean
  className?: string
  count?: number
}) {
  const def = ITEM_BY_ID[kind]
  const s = ITEM_SIZES[size]
  const Tag = onClick ? 'button' : 'div'
  const catColor =
    def.category === 'apply' ? 'bg-wine' : def.category === 'score' ? 'bg-gold text-cocoa-dark' : 'bg-cocoa'
  return (
    <Tag
      onClick={disabled ? undefined : onClick}
      title={`${def.name} — ${def.effect}`}
      className={`group relative ${s.box} shrink-0 overflow-hidden rounded-xl border-2 border-wine/85 bg-cream-light text-left shadow-[0_3px_6px_rgba(60,31,13,0.28)] transition ${
        onClick && !disabled ? 'hover:-translate-y-1 hover:shadow-[0_10px_18px_rgba(60,31,13,0.35)]' : ''
      } ${disabled ? 'opacity-55 saturate-[0.85]' : ''} ${selectable ? 'ring-2 ring-gold ring-offset-1' : ''} ${className}`}
    >
      <div className="relative">
        <img
          src={avatarImage(kind) || itemImage(kind)}
          alt={def.name}
          className="block aspect-square w-full object-cover"
          draggable={false}
        />
        <span className={`absolute left-0 top-0 rounded-br-md px-1 text-[7px] font-bold leading-4 text-white ${catColor}`}>
          {def.category === 'instant' ? '일회성' : def.category === 'apply' ? '재료' : '가산'}
        </span>
        {count !== undefined && count > 1 && (
          <span className="absolute right-0.5 top-0.5 rounded-full bg-cocoa-dark px-1 text-[8px] font-bold text-white">
            ×{count}
          </span>
        )}
      </div>
      <div className="px-1.5 pb-1.5 pt-1">
        <div className={`${s.name} truncate font-display leading-tight text-wine-dark`}>{def.name}</div>
        <div className={`${s.short} mt-0.5 line-clamp-2 leading-tight text-cocoa/75`}>{def.short}</div>
      </div>
    </Tag>
  )
}
