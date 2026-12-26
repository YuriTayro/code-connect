import { useSyncExternalStore } from 'react'
import { getToken, subscribeSession } from './session'

export function useIsLoggedIn() {
  return useSyncExternalStore(subscribeSession, () => getToken() !== null)
}
