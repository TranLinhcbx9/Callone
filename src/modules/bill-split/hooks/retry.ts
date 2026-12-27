/**
 * Thử lại khi rớt mạng, dùng chung ở shared/lib/retry. Trong Chia tiền chỉ dùng cho thao tác an toàn khi gửi hai lần:
 * ghi theo id do client sinh, xóa theo id, và (hợp đồng v1.1) bs_create_group với p_token, bs_rotate_token với
 * p_new_token do client chọn. Không dùng cho bs_delete_group và sửa khoản chi theo version.
 */
export { retryOnNetworkError } from '@/shared/lib/retry'
export type { RetryOptions } from '@/shared/lib/retry'
