import { useState } from 'react'
import { englishPaths } from '@/modules/english/paths'
import { signInWithGoogle } from '@/shared/lib/auth'
import { Button } from '@/shared/ui/button'

/** Lời mời đăng nhập ở trang chính khi tiến độ chưa được lưu. */
export function SignInInvite() {
  const [failed, setFailed] = useState(false)
  const signIn = () => {
    setFailed(false)
    signInWithGoogle(englishPaths.home()).catch(() => setFailed(true))
  }

  return (
    <section className="rounded-xl border border-border bg-card p-5 shadow-xs">
      <h2 className="text-title font-semibold">Tiến độ chưa được lưu</h2>
      <p className="mt-1.5 text-small text-muted-foreground">
        Bạn vẫn học được, nhưng tải lại trang là mất. Đăng nhập để lưu và học tiếp trên máy khác.
      </p>
      <Button variant="outline" className="mt-4 w-full" onClick={signIn}>
        Đăng nhập bằng Google
      </Button>
      {failed && (
        <p role="alert" className="mt-2 text-small text-muted-foreground">
          Chưa mở được trang đăng nhập. Kiểm tra mạng rồi thử lại.
        </p>
      )}
    </section>
  )
}
