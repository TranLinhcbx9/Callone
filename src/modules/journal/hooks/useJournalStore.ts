import { useSyncExternalStore } from 'react'
import { journalStore } from '@/modules/journal/storage'

export function useSession() {
  return useSyncExternalStore(journalStore.subscribe, journalStore.getSession)
}

export function useAccountEmail() {
  return useSyncExternalStore(journalStore.subscribe, journalStore.getAccountEmail)
}

export function useDraft(date: string) {
  return useSyncExternalStore(journalStore.subscribe, () => journalStore.getDraft(date))
}

export function useDraftDates() {
  return useSyncExternalStore(journalStore.subscribe, journalStore.getDraftDates)
}

export function useAuthDenied() {
  return useSyncExternalStore(journalStore.subscribe, journalStore.getAuthDenied)
}
