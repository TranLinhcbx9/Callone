import { useMemo, useSyncExternalStore } from 'react'
import { BANK } from '@/modules/english/domain/bank'
import type { Word } from '@/modules/english/domain/types'
import { englishStore, type EnglishState } from '@/modules/english/storage'

export function useEnglishState(): EnglishState {
  return useSyncExternalStore(englishStore.subscribe, englishStore.getState)
}

/** Từ tự thêm đứng trước kho soạn sẵn. */
export function useAllWords(own: readonly Word[]): readonly Word[] {
  return useMemo(() => [...own, ...BANK], [own])
}
