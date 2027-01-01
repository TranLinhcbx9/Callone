import { useSyncExternalStore } from 'react'
import { authStore, type AuthState } from '@/shared/lib/auth'

export function useAuth(): AuthState {
  return useSyncExternalStore(authStore.subscribe, authStore.getState)
}
