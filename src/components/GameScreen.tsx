import { useState } from 'react'
import { useGameState } from '../game/store'
import { CenterBoard } from './CenterBoard'
import { Header } from './Header'
import { MyArea } from './MyArea'
import { OpponentPanel } from './OpponentPanel'
import {
  CookbookModal,
  GameOverOverlay,
  LogDrawer,
  LogList,
  PeekOverlay,
  RulebookModal,
  ScoringOverlay,
  SetIntroOverlay,
  TradeRequestOverlay,
} from './overlays'

export function GameScreen() {
  const state = useGameState()
  const [rulebook, setRulebook] = useState(false)
  const [cookbook, setCookbook] = useState(false)
  const [logOpen, setLogOpen] = useState(false)
  const isSpectator = state.myPlayerId < 0
  const connecting = state.stage === 'lobby'
  const others = state.players.filter((p) => isSpectator || p.id !== state.myPlayerId).length
  const gridCols =
    others <= 1
      ? 'grid-cols-1'
      : others === 2
        ? 'grid-cols-2'
        : others === 3
          ? 'grid-cols-2 sm:grid-cols-3'
          : others === 4
            ? 'grid-cols-2 xl:grid-cols-4'
            : 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-5'
  const spanLast = others === 3 ? 'last:col-span-2 sm:last:col-span-1' : ''

  return (
    <div className="bg-veggie min-h-dvh">
      <Header onRulebook={() => setRulebook(true)} onCookbook={() => setCookbook(true)} onLog={() => setLogOpen(true)} />

      <main className="mx-auto grid max-w-[1500px] gap-2 px-1.5 pb-[92px] pt-2 sm:px-3 lg:grid-cols-[minmax(0,1fr)_268px] lg:pb-3">
        <div className="min-w-0 space-y-2">
          {isSpectator && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl border-2 border-gold bg-gold/20 px-2 py-1 text-[11.5px] font-bold text-cocoa-dark">
              👀 <b>관전 모드</b> — 이미 시작된 게임을 관전 중입니다. 요리·손패는 가려지고 공개 정보만 보여요. 게임이 끝나면
              로비에서 다음 판에 합류할 수 있습니다.
            </div>
          )}

          <div className={`grid gap-1.5 sm:gap-2 ${gridCols}`}>
            {state.players
              .filter((p) => isSpectator || p.id !== state.myPlayerId)
              .map((p) => (
                <div key={p.id} className={`min-w-0 ${spanLast}`}>
                  <OpponentPanel id={p.id} />
                </div>
              ))}
          </div>

          <CenterBoard />
          {!isSpectator && <MyArea />}
        </div>

        <aside className="hidden min-h-0 lg:block">
          <div className="sticky top-2 rounded-2xl border-2 border-cocoa/20 bg-cream-light/85 p-2 shadow-sm">
            <div className="mb-1 flex items-center gap-1.5">
              <span className="font-display text-[13px] text-cocoa-dark">📜 게임 로그</span>
              <span className="chip ml-auto bg-cocoa/10 text-[9px] text-cocoa/60">{state.log.length}</span>
            </div>
            <div className="thin-scroll max-h-[calc(100dvh-140px)] overflow-y-auto pr-0.5">
              <LogList />
            </div>
          </div>
        </aside>
      </main>

      {connecting && (
        <div className="fixed inset-0 z-40 grid place-items-center bg-cocoa-dark/85 text-cream">
          <div className="text-center">
            <div className="mx-auto mb-2 h-10 w-10 animate-spin rounded-full border-4 border-cream/30 border-t-gold" />
            <div className="font-display text-[15px]">방장과 게임 상태를 맞추는 중…</div>
          </div>
        </div>
      )}

      <SetIntroOverlay />
      <ScoringOverlay />
      <GameOverOverlay />
      <PeekOverlay />
      <TradeRequestOverlay />
      <RulebookModal open={rulebook} onClose={() => setRulebook(false)} />
      <CookbookModal open={cookbook} onClose={() => setCookbook(false)} />
      <LogDrawer open={logOpen} onClose={() => setLogOpen(false)} />
    </div>
  )
}
