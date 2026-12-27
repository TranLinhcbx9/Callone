/**
 * Phần chung của hai trang link chia sẻ (/places/l/<token> và /places/l/<token>/p/<id quán>): tải danh sách theo
 * token, ghi nhớ nó trên máy, và đưa người giữ link sửa sang trang của chủ (đường dẫn không chứa khóa).
 */
import { useEffect } from 'react'
import { useNavigate } from 'react-router'
import type { PlaceList } from '@/modules/places/domain/types'
import { useList } from '@/modules/places/hooks/useList'
import { useRememberList, useSavedLists } from '@/modules/places/hooks/useLocalState'
import { placesStore } from '@/modules/places/storage'
import type { AppError } from '@/shared/lib/errors'

export type SharedListState =
  /** Đang tải, hoặc đang chuyển sang trang của chủ. */
  | { status: 'loading' }
  | { status: 'not-found' }
  | { status: 'failed'; error: AppError; retry: () => void }
  /** Người xem. refreshing: đang tải lại ngầm, dữ liệu có thể chưa phải mới nhất. */
  | { status: 'viewing'; list: PlaceList; refreshing: boolean }

/** ownerPath dựng đường dẫn trang của chủ ứng với trang đang mở (danh sách hay một quán). */
export function useSharedList(token: string, ownerPath: (listId: string) => string): SharedListState {
  const query = useList(token)
  const navigate = useNavigate()
  const saved = useSavedLists()

  // Link đã đổi ở nơi khác thì bỏ luôn bản đã tải trước đó, không cho xem tiếp.
  const gone = query.error?.code === 'PL_LIST_NOT_FOUND'
  const list = gone ? undefined : query.data

  // Phải đứng trước effect điều hướng: lúc trang của chủ mở thì token đã nằm trên máy.
  useRememberList(token, list)

  // Link sửa cũ của một lần đổi link bị mất phản hồi: trang của chủ biết hỏi server và chuyển sang link mới.
  const rotated = gone
    ? saved.find(
        (item) => item.token === token && placesStore.getPendingEditRotation(item.listId)?.oldToken === token,
      )
    : undefined
  const ownerId = list?.role === 'edit' ? list.id : rotated?.listId
  const redirect = ownerId === undefined ? null : ownerPath(ownerId)

  useEffect(() => {
    // replace: mục lịch sử chứa khóa bị ghi đè, bấm Quay lại hay Chia sẻ không lộ link sửa.
    if (redirect !== null) void navigate(redirect, { replace: true })
  }, [navigate, redirect])

  if (redirect !== null) return { status: 'loading' }
  if (gone) return { status: 'not-found' }
  if (list) return { status: 'viewing', list, refreshing: query.isFetching }
  if (query.isError && !query.isFetching) {
    return { status: 'failed', error: query.error, retry: () => void query.refetch() }
  }
  return { status: 'loading' }
}
