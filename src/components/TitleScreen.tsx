import { useState } from 'react'
import { DISHES } from '../data/gameData'
import { dishImage } from '../game/assets'
import { CatChef, ChefHat, VeggieBand } from './mascot'

const HERO_DISHES = ['budae', 'gimbap', 'tteokbokki', 'japchae', 'samgyeopsal']

export function TitleScreen({
  onSolo,
  onMulti,
  onRulebook,
  onCookbook,
}: {
  onSolo: (count: number) => void
  onMulti: () => void
  onRulebook: () => void
  onCookbook: () => void
}) {
  const [count, setCount] = useState(4)
  return (
    <div className="bg-veggie relative min-h-dvh overflow-hidden">
      <VeggieBand className="h-4 w-full opacity-60" />

      <div className="relative mx-auto max-w-5xl px-4 pb-10 pt-2">
        <div className="text-center">
          <div className="mx-auto inline-flex items-center gap-1 rounded-full border-2 border-cocoa/30 bg-cream-light/90 px-3 py-1 text-[10px] font-bold tracking-[0.18em] text-cocoa/70">
            추리 · 심리 보드게임 · 3세트
          </div>
          <h1 className="stroke-title logo-text mt-2 text-[52px] leading-[0.95] sm:text-[86px]">
            키친 파이터
          </h1>
          <div className="mt-1 font-display text-[13px] tracking-[0.42em] text-cocoa/70 sm:text-[16px]">
            최고의 요리사
          </div>
        </div>

        <div className="relative mt-3 flex items-center justify-center">
          <div className="absolute inset-x-0 bottom-2 mx-auto h-24 w-64 rounded-full bg-cocoa/15 blur-2xl" />
          <CatChef size={200} className="relative z-20 drop-shadow-[0_12px_18px_rgba(60,31,13,0.35)]" mood="smile" />
          <div className="pointer-events-none absolute inset-0 hidden sm:block">
            {HERO_DISHES.map((id, i) => {
              const angle = -26 + i * 13
              const x = [-190, -95, 0, 95, 190][i]
              return (
                <img
                  key={id}
                  src={dishImage(id)}
                  alt={DISHES.find((d) => d.id === id)?.name ?? ''}
                  className="absolute left-1/2 top-1/2 w-[150px] rounded-xl border-[3px] border-cocoa/50 shadow-xl"
                  style={{
                    transform: `translate(calc(-50% + ${x}px), -50%) rotate(${angle}deg)`,
                    opacity: i === 2 ? 0 : 0.95,
                    zIndex: 10 - Math.abs(2 - i),
                  }}
                  draggable={false}
                />
              )
            })}
          </div>
        </div>

        <p className="mx-auto mt-2 max-w-xl text-center text-[12px] leading-relaxed text-cocoa/75 sm:text-[13px]">
          세트가 시작하면 모두의 요리가 딱 <b>10초</b> 공개됩니다. 그 뒤엔 상대 요리만 보이지 않아요 — 내 요리는 언제나 확인 가능.
          <br />
          정체 모를 재료를 가져오고, 떠넘기고, 아이템으로 흔들어 — 기억과 심리로 접시를 완성하세요.
        </p>

        <div className="mx-auto mt-4 flex max-w-md flex-col items-center gap-2">
          <div className="flex w-full items-center justify-center gap-2">
            <span className="text-[11px] font-bold text-cocoa/60">인원</span>
            {[4, 5].map((n) => (
              <button
                key={n}
                onClick={() => setCount(n)}
                className={`rounded-xl border-2 px-3 py-1 text-[12px] font-bold ${
                  count === n ? 'border-brand bg-brand text-white shadow' : 'border-cocoa/25 bg-cream-light text-cocoa/70'
                }`}
              >
                {n}인전 {n === 4 ? '(AI 3)' : '(AI 4)'}
              </button>
            ))}
          </div>
          <button onClick={() => onSolo(count)} className="btn btn-primary w-full px-6 py-3 text-[18px]">
            <ChefHat size={22} /> 솔로 플레이 <span className="text-[12px] opacity-80">({count}인)</span>
          </button>
          <button onClick={onMulti} className="btn btn-wine w-full px-6 py-2.5 text-[15px]">
            📱 멀티플레이 <span className="text-[11px] opacity-80">방 만들기 · 코드로 참가</span>
          </button>
          <div className="flex w-full gap-2">
            <button onClick={onRulebook} className="btn btn-ghost flex-1 py-2 text-[12.5px]">
              📖 룰북
            </button>
            <button onClick={onCookbook} className="btn btn-ghost flex-1 py-2 text-[12.5px]">
              🍲 요리 도감
            </button>
          </div>
        </div>

        <div className="mx-auto mt-5 grid max-w-2xl grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            { t: '10초의 기억', d: '공개된 요리를 외워라' },
            { t: '32종 재료', d: '80장의 재료 카드' },
            { t: '10종 아이템', d: '30장의 방해 카드' },
            { t: '3세트 승부', d: '식기류 토큰 쟁탈전' },
          ].map((c) => (
            <div key={c.t} className="rounded-xl border-2 border-cocoa/15 bg-cream-light/80 px-2 py-1.5 text-center shadow-sm">
              <div className="font-display text-[12.5px] text-brand-dark">{c.t}</div>
              <div className="text-[9.5px] text-cocoa/60">{c.d}</div>
            </div>
          ))}
        </div>

        <div className="mt-4 text-center text-[9px] text-cocoa/40">
          KITCHEN FIGHTER · official rulebook based web edition · 4P (You vs 3 AI)
        </div>
      </div>
    </div>
  )
}
