import { keepPreviousData, queryOptions, useQuery } from '@tanstack/react-query'
import { LIST_ID_PATTERN, TOKEN_PATTERN } from '@/modules/places/api/contract'
import { placesKeys } from '@/modules/places/api/keys'
import { getList, getLists } from '@/modules/places/api/rpc'
import type { ListSummary, PlaceList } from '@/modules/places/domain/types'
import { AppError } from '@/shared/lib/errors'

/**
 * Cấu hình truy vấn một danh sách. Token sai định dạng báo luôn PL_LIST_NOT_FOUND ở client, không tốn một lượt gọi
 * mạng, để trang xử lý chung một đường lỗi với token đúng dạng nhưng không tồn tại.
 */
export function listQueryOptions(token: string) {
  return queryOptions<PlaceList, AppError>({
    queryKey: placesKeys.list(token),
    queryFn: async () => {
      // Chủ đăng nhập mở danh sách bằng id thay cho token.
      if (!TOKEN_PATTERN.test(token) && !LIST_ID_PATTERN.test(token)) {
        throw new AppError({ kind: 'app', code: 'PL_LIST_NOT_FOUND', status: 404, message: 'Token sai định dạng' })
      }
      return getList(token)
    },
  })
}

/** Một danh sách theo token sửa hoặc xem; data.role cho biết quyền. */
export function useList(token: string | undefined) {
  return useQuery({ ...listQueryOptions(token ?? ''), enabled: Boolean(token) })
}

/**
 * Tóm tắt các danh sách đã lưu, cho trang module. Token không dùng được thì không có trong kết quả. Ghép với danh sách
 * đã lưu theo token (thứ tự kết quả không nhất thiết theo lần mở gần nhất). Giữ kết quả cũ trong lúc tập token đổi.
 */
export function useListSummaries(tokens: readonly string[]) {
  return useQuery<ListSummary[], AppError>({
    queryKey: placesKeys.summariesFor(tokens),
    queryFn: () => getLists(tokens),
    enabled: tokens.length > 0,
    placeholderData: keepPreviousData,
  })
}
