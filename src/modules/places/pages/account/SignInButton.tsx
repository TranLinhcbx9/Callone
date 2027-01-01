import { useLocation } from 'react-router'
import { toast } from 'sonner'
import { signInWithGoogle } from '@/shared/lib/auth'
import { Button } from '@/shared/ui/button'

export function SignInButton({ variant = 'default' }: { variant?: 'default' | 'outline' }) {
  const { pathname } = useLocation()
  return (
    <Button
      type="button"
      size="lg"
      variant={variant}
      onClick={() => {
        signInWithGoogle(pathname).catch(() => toast.error('Không mở được đăng nhập Google. Thử lại nhé.'))
      }}
    >
      Đăng nhập bằng Google
    </Button>
  )
}
