import { createContext, useContext, useSyncExternalStore } from 'react'
import type { GameState } from './types'
import type { GameClient } from '../net/client'

export const ClientContext = createContext<GameClient | null>(null)

export function useClient(): GameClient {
  const client = useContext(ClientContext)
  if (!client) throw new Error('ClientContext missing')
  return client
}

export function useGameState(): GameState {
  const client = useClient()
  return useSyncExternalStore(client.subscribe, client.getSnapshot, client.getSnapshot)
}
