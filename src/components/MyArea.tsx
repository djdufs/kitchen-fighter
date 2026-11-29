import { useState } from 'react'
import { ITEM_BY_ID } from '../data/gameData'
import { useClient, useGameState } from '../game/store'
import { DishCard, IngredientCard, ItemCard } from './cards'
import { DishDetailModal } from './overlays'
import { PlayerAvatar, TokenBadge } from './PlayerAvatar'
import { CardIcon, PlateIcon } from './icons'

export function MyArea() {
  const state = useGameState()
  const client = useClient()
  const me = state.players[state.myPlayerId]
  const pending = state.pending
  const [dishOpen, setDishOpen] = useState(false)
  const pickOwn = pending?.step === 'own-material'
  const myTurn = state.turnPlayerId === state.myPlayerId && state.turnStage === 'item'
  const canUseItem = myTurn && !pending && state.stage === 'turn'
  const bombCount = me.tray.filter((t) => t.attached.includes('msg-bomb')).length

  return (
    <section className="space-y-2">
      <div className="tray p-2 sm:p-2.5">
        <div className="relative z-10 flex items-start gap-2">
          <div className="w-[92px] shrink-0 sm:w-[120px]">
            <div className="mb-1 flex items-center gap-1">
              <PlayerAvatar id={state.myPlayerId} size={22} active={state.turnPlayerId === state.myPlayerId} />
              <span className="font-display text-[12px] text-cocoa-dark">나</span>
              <TokenBadge count={me.tokens} />
            </div>
            <div className="relative">
              <DishCard
                dishId={me.dishId}
                faceUp={!!me.dishId}
                msgBomb={bombCount}
                msgPlus={me.msgPlus}
                label="내 요리"
                onClick={me.dishId ? () => setDishOpen(true) : undefined}
              />
              {me.dishId && (
                <span className="pointer-events-none absolute bottom-1 right-1 rounded-full bg-cocoa-dark/85 px-1.5 py-0.5 text-[8px] font-bold leading-none text-cream shadow">
                  🔍 확대
                </span>
              )}
            </div>
            <div className="mt-0.5 rounded bg-cocoa-dark/80 px-1 py-0.5 text-center text-[8px] font-bold text-cream/80">
              {state.dishesRevealed ? '심사 중 · 눌러서 확대' : '내 요리 · 눌러서 확대'}
            </div>
          </div>

          <div className="min-w-0 flex-1">
            <div className="mb-1 flex flex-wrap items-center gap-1.5">
              <span className="font-display text-[13px] text-cocoa-dark"><PlateIcon size={13} /> 내 급식판</span>
              <span className="chip bg-cocoa/10 text-[9px] text-cocoa/70">재료 {me.tray.length}</span>
              {me.msgPlus > 0 && (
                <span className="chip bg-gold text-[9px] text-cocoa-dark">MSG 추가 +{me.msgPlus * 3}</span>
              )}
              {bombCount > 0 && <span className="chip bg-wine text-[9px] text-white">💣 MSG 폭발 ×{bombCount}</span>}
              {pickOwn && <span className="chip bg-gold text-[9px] text-cocoa-dark ring-pick">고를 재료를 클릭</span>}
            </div>

            <div className="flex min-h-[86px] flex-wrap content-start gap-1.5">
              {me.tray.length === 0 && (
                <>
                  {[0, 1, 2, 3].map((i) => (
                    <div key={i} className="tray-slot h-[86px] w-[68px]" />
                  ))}
                  <div className="flex items-center pl-2 text-[10px] text-cocoa/50">
                    아직 재료가 없습니다.
                    <br />
                    턴이 오면 중앙의 카드를 가져오세요.
                  </div>
                </>
              )}
              {me.tray.map((entry, i) => (
                <IngredientCard
                  key={entry.uid}
                  name={entry.name}
                  size="lg"
                  attached={entry.attached}
                  selectable={pickOwn}
                  onClick={pickOwn ? () => client.pickOwnMaterial(entry.uid) : undefined}
                  className="anim-pop"
                  title={`${entry.name}${
                    entry.attached.includes('ultimate-recipe') ? ' · 궁극의 레시피(×2)' : ''
                  }${entry.attached.includes('msg-bomb') ? ' · MSG 폭발(−|점수|×2)' : ''}`}
                  // eslint-disable-next-line
                  data-index={i}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="rounded-2xl border-2 border-cocoa/20 bg-cream-light/80 p-1.5 shadow-sm">
        <div className="mb-1 flex items-center gap-1.5">
          <span className="font-display text-[12.5px] text-cocoa-dark"><CardIcon size={13} /> 내 아이템</span>
          <span className="chip bg-brand/15 text-[9px] text-brand-dark">{me.hand.length}장</span>
          <span className="ml-auto hidden text-[9.5px] text-cocoa/55 sm:block">
            {canUseItem ? '재료를 고르기 전에 클릭해서 사용' : myTurn ? '아이템 사용 단계' : '내 턴에만 사용할 수 있어요'}
          </span>
        </div>
        <div className="thin-scroll hand-scroll flex gap-1.5 overflow-x-auto pb-1">
          {me.hand.length === 0 && (
            <div className="flex h-[92px] flex-1 items-center justify-center rounded-lg border border-dashed border-cocoa/25 text-[10px] text-cocoa/45">
              아이템이 없습니다 — 다음 라운드에 지급됩니다
            </div>
          )}
          {me.hand.map((it) => (
            <ItemCard
              key={it.uid}
              kind={it.kind}
              size="md"
              disabled={!canUseItem}
              selectable={canUseItem}
              onClick={() => client.useItem(it.uid)}
            />
          ))}
        </div>
      </div>

      <DishDetailModal
        dishId={dishOpen ? me.dishId : null}
        onClose={() => setDishOpen(false)}
        ownerName="내 요리"
      />
    </section>
  )
}

export function ItemLegend() {
  return (
    <div className="hidden flex-wrap gap-1 xl:flex">
      {Object.values(ITEM_BY_ID).map((i) => (
        <span key={i.id} className="chip bg-cocoa/8 text-[8.5px] text-cocoa/60">
          {i.name}
        </span>
      ))}
    </div>
  )
}
