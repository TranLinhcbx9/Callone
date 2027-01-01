import { signInWithGoogle } from '@/shared/lib/auth'
import { toast } from 'sonner'

/** Nút "Đăng nhập với Google". Mất mạng thì ở lại app: chuyển trang lúc này chỉ ra trang lỗi của trình duyệt. */
export async function startSignIn(returnTo: string): Promise<void> {
  if (navigator.onLine === false) {
    toast.error('Không có mạng. Kết nối mạng rồi đăng nhập.')
    return
  }
  try {
    await signInWithGoogle(returnTo)
  } catch {
    toast.error('Chưa mở được trang đăng nhập. Thử lại sau.')
  }
}
