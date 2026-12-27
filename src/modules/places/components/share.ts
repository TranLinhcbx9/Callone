/**
 * Hộp chia sẻ của hệ điều hành. Cùng cách làm với Chia tiền, viết lại vì module không được import module khác.
 */

/**
 * Chỉ dùng trên máy cảm ứng (điện thoại, máy tính bảng): hộp chia sẻ của Windows hay macOS chọn ứng dụng rất vụng
 * so với việc chép link rồi dán vào Zalo hay Messenger.
 */
export function canShareNatively(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    typeof navigator.share === 'function' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches
  )
}

export type ShareResult = 'shared' | 'cancelled' | 'failed'

export async function shareNatively(data: ShareData): Promise<ShareResult> {
  try {
    await navigator.share(data)
    return 'shared'
  } catch (error) {
    // Người dùng đóng hộp chia sẻ không phải lỗi. Không log gì ở đây: data chứa link có khóa.
    return error instanceof DOMException && error.name === 'AbortError' ? 'cancelled' : 'failed'
  }
}
