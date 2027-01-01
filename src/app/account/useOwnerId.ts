import { useSyncExternalStore } from 'react'
import { getOwnerId } from '@/shared/lib/accountOwner'

function subscribe(listener: () => void) {
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

export function useOwnerId(): string | null {
  return useSyncExternalStore(subscribe, getOwnerId)
}
