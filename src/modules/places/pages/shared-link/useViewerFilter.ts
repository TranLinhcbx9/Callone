import { useState } from 'react'
import type { ListFilter } from '@/modules/places/domain/list'

/** Người xem không có tab trạng thái: server chỉ gửi quán đã ăn. */
export const NO_FILTER: ListFilter = { query: '', city: null, mealTime: null, tag: null, status: null }

/**
 * Nhớ bộ lọc theo danh sách trong lần chạy app này, để xem một quán rồi quay lại không phải lọc lại từ đầu. Chỉ giữ
 * trong bộ nhớ: đưa lên URL thì link người xem chép đi gửi tiếp sẽ mang theo cả bộ lọc.
 */
const remembered = new Map<string, ListFilter>()

export function useViewerFilter(listId: string): readonly [ListFilter, (patch: Partial<ListFilter>) => void] {
  const [filter, setFilter] = useState(() => remembered.get(listId) ?? NO_FILTER)

  function patchFilter(patch: Partial<ListFilter>) {
    setFilter((current) => {
      const next = { ...current, ...patch }
      remembered.set(listId, next)
      return next
    })
  }

  return [filter, patchFilter]
}
