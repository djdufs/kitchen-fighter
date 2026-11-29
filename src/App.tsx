import { useCallback, useState } from 'react'
import { DEFAULT_SEATS, GameEngine } from './game/engine'
import { ClientContext, useGameState } from './game/store'
import { GameScreen } from './components/GameScreen'
import { TitleScreen } from './components/TitleScreen'
import { CookbookModal, RulebookModal } from './components/overlays'
import { LobbyScreen } from './components/LobbyScreen'
import { LocalClient, type GameClient } from './net/client'
import type { Room } from './net/room'

function Shell() {
  const state = useGameState()
  return (
    <>
      <GameScreen />
      <div className="hidden">{state.version}</div>
    </>
  )
}

export default function App() {
  const [client, setClient] = useState<GameClient | null>(null)
  const [screen, setScreen] = useState<'title' | 'lobby'>('title')
  const [room, setRoom] = useState<Room | null>(null)
  const [rulebook, setRulebook] = useState(false)
  const [cookbook, setCookbook] = useState(false)

  const backToLobby = useCallback(() => {
    setClient((prev) => {
      prev?.dispose()
      return null
    })
    setScreen('lobby')
  }, [])

  const startSolo = (count: number) => {
    // 검증·관전용: ?speed=0.4&auto=1
    const params = new URLSearchParams(window.location.search)
    const speedRaw = params.get('speed')
    const speed = speedRaw !== null && !Number.isNaN(Number(speedRaw)) ? Number(speedRaw) : 1
    const autoLocal = params.get('auto') === '1'
    const engine = new GameEngine({ seats: DEFAULT_SEATS, playerCount: count, speed, autoLocal })
    ;(window as unknown as { __kitchenFighter?: GameEngine }).__kitchenFighter = engine
    engine.startGame()
    const local = new LocalClient(engine, 0)
    ;(window as unknown as { __kitchenClient?: GameClient }).__kitchenClient = local
    setClient(local)
  }

  const startMulti = (c: GameClient) => {
    c.onExit = backToLobby
    ;(window as unknown as { __kitchenClient?: GameClient }).__kitchenClient = c
    setClient(c)
  }

  if (client) {
    return (
      <ClientContext.Provider value={client}>
        <Shell />
      </ClientContext.Provider>
    )
  }

  return (
    <>
      {screen === 'title' ? (
        <TitleScreen
          onSolo={startSolo}
          onMulti={() => setScreen('lobby')}
          onRulebook={() => setRulebook(true)}
          onCookbook={() => setCookbook(true)}
        />
      ) : (
        <LobbyScreen
          initialRoom={room}
          onRoom={(r) => {
            setRoom(r)
            ;(window as unknown as { __kitchenRoom?: Room | null }).__kitchenRoom = r
          }}
          onStart={startMulti}
          onExit={backToLobby}
          onBack={() => setScreen('title')}
        />
      )}
      <RulebookModal open={rulebook} onClose={() => setRulebook(false)} />
      <CookbookModal open={cookbook} onClose={() => setCookbook(false)} />
    </>
  )
}
