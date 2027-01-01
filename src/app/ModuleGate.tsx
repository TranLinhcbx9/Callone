import { ClockIcon, LockIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Outlet, useLocation } from 'react-router'
import { gateFor } from '@/app/account/session'
import { startSignIn } from '@/app/account/signIn'
import { useOwnerId } from '@/app/account/useOwnerId'
import { AppLoading } from '@/app/layout/AppLoading'
import { useAuth } from '@/shared/hooks/useAuth'
import type { AppModule } from '@/shared/types/module'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { Button } from '@/shared/ui/button'

/**
 * Chặn vào module chưa sẵn sàng hoặc cần đăng nhập. Chỉ access 'private' bị khóa; các loại còn lại module tự lo
 * lời mời đăng nhập. Màn khóa không bảo vệ dữ liệu: quyền thật nằm ở database hay ở Google.
 */
export function ModuleGate({ module }: { module: AppModule }) {
  if (module.status === 'soon') {
    return <GateMessage icon={<ClockIcon />} title={module.title} message="Module này sắp ra mắt." />
  }
  if (module.access === 'private') return <PrivateGate title={module.title} />
  return <Outlet />
}

function PrivateGate({ title }: { title: string }) {
  const auth = useAuth()
  const ownerId = useOwnerId()
  const { pathname } = useLocation()
  const gate = gateFor(auth, ownerId)
  if (gate === 'open') return <Outlet />
  if (gate === 'loading') return <AppLoading />
  return (
    <GateMessage
      icon={<LockIcon />}
      title={title}
      message="Cần đăng nhập để dùng module này."
      primary={<Button onClick={() => void startSignIn(pathname)}>Đăng nhập với Google</Button>}
    />
  )
}

function GateMessage({ icon, title, message, primary }: { icon: ReactNode; title: string; message: string; primary?: ReactNode }) {
  return (
    <PageBody>
      <EmptyState
        className="pt-24"
        icon={icon}
        title={title}
        description={message}
        action={
          <div className="flex flex-wrap justify-center gap-2">
            {primary}
            <Button variant="outline" asChild>
              <AppLink href="/">Về trang chủ</AppLink>
            </Button>
          </div>
        }
      />
    </PageBody>
  )
}
