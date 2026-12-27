/**
 * Tab và bộ lọc của trang danh sách của chủ. Nhớ theo danh sách trong lần chạy app: vào xem một quán rồi quay lại vẫn
 * đúng chỗ đang chọn.
 */
import { useEffect, useState } from 'react'
import { filterPlaces, type ListFilter } from '@/modules/places/domain/list'
import type { Place } from '@/modules/places/domain/types'

const INITIAL_FILTER: ListFilter = { query: '', city: null, mealTime: null, tag: null, status: 'eaten' }

const remembered = new Map<string, ListFilter>()

/** Bộ lọc để thấy được một quán: sang tab của nó, và bỏ tìm và lọc nếu chúng đang giấu nó. */
export function filterShowing(current: ListFilter, place: Place): ListFilter {
  const onTab = { ...current, status: place.status }
  return filterPlaces([place], onTab).length > 0 ? onTab : { ...INITIAL_FILTER, status: place.status }
}

/** Gọi trước khi rời form thêm quán, không thì quán mới có thể nằm ở tab khác và tưởng như chưa lưu. */
export function showInList(listId: string, place: Place): void {
  remembered.set(listId, filterShowing(remembered.get(listId) ?? INITIAL_FILTER, place))
}

export function useListFilter(listId: string) {
  const [filter, setFilter] = useState(() => remembered.get(listId) ?? INITIAL_FILTER)
  useEffect(() => {
    remembered.set(listId, filter)
  }, [listId, filter])
  const patch = (changes: Partial<ListFilter>) => setFilter((current) => ({ ...current, ...changes }))
  return [filter, patch] as const
}
