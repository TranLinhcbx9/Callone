/**
 * Cập nhật cache React Query sau khi ghi. Mọi hàm ghi của server (trừ xóa danh sách) trả về snapshot mới nhất, nên
 * đặt thẳng snapshot đó vào cache, không cần gọi lại pl_get_list.
 */
import type { QueryClient } from '@tanstack/react-query'
import { placesKeys } from '@/modules/places/api/keys'
import type { PlaceList } from '@/modules/places/domain/types'
import { toAppError } from '@/shared/lib/errors'

/** Làm mới mọi tóm tắt danh sách (trang module). Chỉ query đang hiển thị mới tải lại ngay. */
export function invalidateSummaries(queryClient: QueryClient): void {
  for (const queryKey of [placesKeys.summaries(), placesKeys.public(), placesKeys.myListsAll()]) {
    void queryClient.invalidateQueries({ queryKey })
  }
}

/** Đặt snapshot vừa ghi vào cache. Hủy trước các lần tải đang chạy để chúng không về sau và đè dữ liệu cũ. */
export async function commitList(queryClient: QueryClient, token: string, list: PlaceList): Promise<void> {
  const queryKey = placesKeys.list(token)
  await queryClient.cancelQueries({ queryKey })
  queryClient.setQueryData(queryKey, list)
  invalidateSummaries(queryClient)
}

/** Bỏ hẳn query của một token không còn dùng (danh sách đã xóa, hoặc link đã đổi). */
export async function removeListQueries(queryClient: QueryClient, token: string): Promise<void> {
  const queryKey = placesKeys.list(token)
  await queryClient.cancelQueries({ queryKey })
  queryClient.removeQueries({ queryKey })
}

/** Mã lỗi cho biết bản đang có trong cache đã cũ so với server. */
const STALE_CODES: ReadonlySet<string> = new Set(['PL_CONFLICT', 'PL_NOT_FOUND', 'PL_LIST_NOT_FOUND'])

/** Ghi thất bại vì dữ liệu đã đổi ở nơi khác thì tải lại ngay, để giao diện thấy bản mới nhất. */
export function refreshListIfStale(queryClient: QueryClient, token: string, error: unknown): void {
  if (!STALE_CODES.has(toAppError(error).code)) return
  void queryClient.invalidateQueries({ queryKey: placesKeys.list(token) })
}
