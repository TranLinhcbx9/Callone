/**
 * Khôi phục sau khi mất phản hồi (hợp đồng mục 10). Token mới đã được ghi xuống máy trước khi gọi server, nên chỉ cần
 * HỎI (pl_get_lists, chỉ đọc) xem token đó đã sống chưa. Không bao giờ tự tạo hay tự đổi link.
 */
import type { QueryClient } from '@tanstack/react-query'
import type * as rpc from '@/modules/places/api/rpc'
import { placesKeys } from '@/modules/places/api/keys'
import type { PlaceList } from '@/modules/places/domain/types'
import { invalidateSummaries, removeListQueries } from '@/modules/places/hooks/cache'
import type { PendingCreate, PlacesStore } from '@/modules/places/storage'

export interface RecoveryDeps {
  queryClient: QueryClient
  api: Pick<typeof rpc, 'getLists'>
  store: PlacesStore
}

/**
 * Server đã xác nhận link sửa mới: đặt snapshot (nếu có) vào key mới trước, rồi chuyển mục đã lưu, nên trang đang mở
 * không nháy. Cache của token cũ bị bỏ hẳn: để lại thì mở nhầm link cũ sẽ ghi token đã chết đè lên token mới.
 */
export async function adoptEditToken(
  { queryClient, store }: Pick<RecoveryDeps, 'queryClient' | 'store'>,
  listId: string,
  oldToken: string,
  newToken: string,
  list?: PlaceList,
): Promise<void> {
  if (list) queryClient.setQueryData(placesKeys.list(newToken), list)
  store.replaceEditToken(listId, oldToken, newToken)
  await removeListQueries(queryClient, oldToken)
  invalidateSummaries(queryClient)
}

/**
 * Lần đổi link sửa đang chờ của một danh sách:
 * - Token mới đang sống: đã đổi xong mà mất phản hồi. Chuyển sang token mới và trả nó.
 * - Token cũ còn sống: yêu cầu chưa tới server. Giữ lần đang chờ (bấm lại dùng đúng token mới đó), trả null.
 * - Cả hai đều không sống (xóa hoặc đổi từ máy khác): bỏ lần đang chờ, trả null.
 * Rớt mạng thì ném AppError và giữ nguyên.
 */
export async function resumePendingEditRotation(deps: RecoveryDeps, listId: string): Promise<string | null> {
  const pending = deps.store.getPendingEditRotation(listId)
  if (!pending) return null

  const alive = new Set((await deps.api.getLists([pending.oldToken, pending.newToken])).map((item) => item.token))
  if (alive.has(pending.newToken)) {
    await adoptEditToken(deps, listId, pending.oldToken, pending.newToken)
    return pending.newToken
  }
  if (!alive.has(pending.oldToken)) deps.store.clearPendingEditRotation(listId, pending.newToken)
  return null
}

/**
 * Lần tạo danh sách đang chờ: nếu server đã tạo thì đưa vào "Danh sách của bạn" và trả id. Chưa có thì giữ nguyên, lần
 * bấm "Tạo" sau với cùng tên gửi lại đúng token đó.
 */
export async function resumePendingCreate(
  { api, store }: Pick<RecoveryDeps, 'api' | 'store'>,
  pending: PendingCreate | null = store.getPendingCreate(),
): Promise<string | null> {
  if (!pending) return null
  const [found] = await api.getLists([pending.token])
  if (found?.role !== 'edit') return null
  // Ghi nhớ trước, bỏ lần đang chờ sau: token luôn nằm ở ít nhất một chỗ.
  store.rememberList({ listId: found.id, role: 'edit', token: pending.token, title: found.title })
  store.clearPendingCreate(pending.token)
  return found.id
}
