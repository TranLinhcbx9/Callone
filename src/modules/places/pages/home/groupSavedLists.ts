/**
 * Chia danh sách đã lưu vào ba phần của trang Quán ăn, và chọn quyền lẫn khóa để mở từng dòng. Tách khỏi trang để test
 * được bằng dữ liệu thường.
 */
import type { Role } from '@/modules/places/domain/types'
import type { SavedList } from '@/modules/places/storage'

export interface HomeRow {
  list: SavedList
  /** Quyền và khóa để mở dòng này. Khác bản đã lưu khi link sửa đã chết mà máy còn giữ link xem. */
  role: Role
  token: string
}

export interface SavedListGroups {
  own: HomeRow[]
  received: HomeRow[]
  dead: HomeRow[]
}

export interface GroupContext {
  /** Server đã trả lời cho đúng tập link này. Chưa thì chưa kết luận link nào đã chết. */
  answered: boolean
  usable: (token: string) => boolean
  /** Danh sách còn lần đổi link sửa đang chờ: có thể vẫn sống dưới link mới. */
  rotating: (listId: string) => boolean
}

/** Giữ nguyên thứ tự đưa vào (mở gần nhất trước). */
export function groupSavedLists(
  lists: readonly SavedList[],
  { answered, usable, rotating }: GroupContext,
): SavedListGroups {
  const groups: SavedListGroups = { own: [], received: [], dead: [] }
  for (const list of lists) {
    const { listId, role, token, viewToken } = list
    const stored: HomeRow = { list, role, token }
    if (!answered || usable(token) || rotating(listId)) {
      ;(role === 'edit' ? groups.own : groups.received).push(stored)
    } else if (viewToken !== undefined && usable(viewToken)) {
      groups.received.push({ list, role: 'view', token: viewToken })
    } else {
      groups.dead.push(stored)
    }
  }
  return groups
}
