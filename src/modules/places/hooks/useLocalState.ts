/**
 * Hook đọc dữ liệu lưu trên máy (danh sách đã lưu, thành phố lần trước, bản nháp) và tự cập nhật khi đổi, kể cả khi
 * tab khác của cùng trình duyệt ghi vào.
 */
import { useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { placesKeys } from '@/modules/places/api/keys'
import type { PlaceList } from '@/modules/places/domain/types'
import { isAccountEntry, placesStore, type PlaceDraftEntry, type SavedList } from '@/modules/places/storage'

function useStored<T>(read: () => T): T {
  return useSyncExternalStore(placesStore.subscribe, read, read)
}

/** Mọi danh sách đã lưu, mở gần nhất trước. role 'edit' là "của bạn", 'view' là "được gửi cho bạn". */
export function useSavedLists(): readonly SavedList[] {
  return useStored(placesStore.getSavedLists)
}

export function useSavedList(listId: string | undefined): SavedList | null {
  return useStored(() => (listId ? placesStore.getSavedList(listId) : null))
}

/** Token sửa đang giữ của danh sách, null nếu máy này không có (trang của chủ hướng dẫn dán link sửa). */
export function useEditToken(listId: string | undefined): string | null {
  return useStored(() => (listId ? placesStore.editTokenFor(listId) : null))
}

export function useLastCity(): string | null {
  return useStored(placesStore.getLastCity)
}

/** Bỏ danh sách khỏi máy này, không đụng tới server. */
export function useForgetList(): (listId: string) => void {
  return useCallback((listId: string) => placesStore.forgetList(listId), [])
}

/** Ghi nhớ danh sách vừa mở được bằng token. */
export function rememberOpenedList(
  queryClient: QueryClient,
  token: string,
  { id, role, title }: Pick<PlaceList, 'id' | 'role' | 'title'>,
): void {
  const previous = placesStore.editTokenFor(id)
  placesStore.rememberList({ listId: id, role, token, title })
  // Link sửa mới thay link cũ: bỏ cache của link cũ, để mở nhầm nó không ghi token đã chết đè lên token mới.
  if (role === 'edit' && previous && previous !== token) {
    queryClient.removeQueries({ queryKey: placesKeys.list(previous) })
  }
}

/**
 * Ghi nhớ danh sách khi mở được bằng token, và khi nó đổi tên. Trang /l/<token> phải gọi hook này TRƯỚC effect điều
 * hướng sang /m/<id>, để trang của chủ đã có token khi mở.
 */
export function useRememberList(token: string | undefined, list: PlaceList | undefined): void {
  const queryClient = useQueryClient()
  const { id, role, title } = list ?? {}
  useEffect(() => {
    if (!token || !id || !role || title === undefined) return
    rememberOpenedList(queryClient, token, { id, role, title })
  }, [token, id, role, title, queryClient])
}

/** [còn phải nhắc giữ link sửa, gọi sau khi đã chép hoặc gửi link sửa] */
export function useEditLinkReminder(listId: string | undefined): readonly [boolean, () => void] {
  const list = useSavedList(listId)
  const markSaved = useCallback(() => {
    if (listId) placesStore.markEditLinkSaved(listId)
  }, [listId])
  // Mục mở bằng tài khoản không có link sửa để cất.
  return [list?.role === 'edit' && !isAccountEntry(list) && !list.editLinkSaved, markSaved]
}

export interface PlaceDraftState {
  /** null khi chưa có bản nháp. */
  entry: PlaceDraftEntry | null
  save: (entry: PlaceDraftEntry) => void
  clear: () => void
}

/** Bản nháp của form thêm (key là NEW_PLACE_KEY) hoặc sửa (key là id quán). */
export function usePlaceDraft(listId: string | undefined, key: string): PlaceDraftState {
  const entry = useStored(() => (listId ? placesStore.getDraft(listId, key) : null))
  const save = useCallback(
    (next: PlaceDraftEntry) => {
      if (listId) placesStore.setDraft(listId, key, next)
    },
    [listId, key],
  )
  const clear = useCallback(() => {
    if (listId) placesStore.clearDraft(listId, key)
  }, [listId, key])
  return { entry, save, clear }
}
