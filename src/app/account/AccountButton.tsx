import { useQueryClient } from '@tanstack/react-query'
import { LogInIcon, LogOutIcon, UserIcon } from 'lucide-react'
import { useState } from 'react'
import { useLocation } from 'react-router'
import { toast } from 'sonner'
import { loadHooks, ownerDeps } from '@/app/account/deps'
import { collectWarnings, runSignOut } from '@/app/account/session'
import { startSignIn } from '@/app/account/signIn'
import { useOwnerId } from '@/app/account/useOwnerId'
import { useAuth } from '@/shared/hooks/useAuth'
import { clearOwnerId } from '@/shared/lib/accountOwner'
import { cn } from '@/shared/lib/utils'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

/**
 * Nút tài khoản: compact ở đầu trang chủ trên điện thoại, rail ở chân thanh bên trên máy tính.
 * Phiên hết hạn mà máy còn chủ thì vẫn có menu, để đăng nhập lại hoặc xóa dữ liệu bằng Đăng xuất.
 */
export function AccountButton({ variant }: { variant: 'compact' | 'rail' }) {
  const auth = useAuth()
  const ownerId = useOwnerId()
  const { pathname } = useLocation()
  const queryClient = useQueryClient()
  const [warnings, setWarnings] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const rail = variant === 'rail'
  const account = auth.status === 'signed-in' ? auth.account : null

  if (auth.status === 'loading' && ownerId === null) return null

  if (!account && ownerId === null) {
    return (
      <Button variant="outline" size={rail ? 'lg' : 'sm'} className={cn(rail && 'w-full')} onClick={() => void startSignIn(pathname)}>
        <LogInIcon />
        Đăng nhập
      </Button>
    )
  }

  async function leave() {
    setBusy(true)
    try {
      await runSignOut({ ...ownerDeps, clearOwnerId })
    } catch {
      toast.error('Chưa đăng xuất được. Thử lại sau.')
    } finally {
      await queryClient.resetQueries()
      setBusy(false)
    }
  }

  async function askToLeave() {
    // Supabase không bỏ được phiên khi mất mạng, nên dừng trước khi xóa gì.
    if (navigator.onLine === false) {
      toast.error('Không có mạng. Kết nối mạng rồi đăng xuất.')
      return
    }
    try {
      const found = collectWarnings(await loadHooks())
      if (found.length > 0) setWarnings(found)
      else await leave()
    } catch {
      toast.error('Chưa đăng xuất được. Thử lại sau.')
    }
  }

  const name = account?.name ?? 'Phiên đã hết hạn'
  const avatar = (
    <Avatar size={rail ? 'sm' : 'default'}>
      {account?.avatarUrl && <AvatarImage src={account.avatarUrl} alt="" />}
      <AvatarFallback>
        <UserIcon className="size-4" aria-hidden="true" />
      </AvatarFallback>
    </Avatar>
  )

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          {rail ? (
            <Button variant="ghost" size="lg" className="w-full justify-start" aria-label="Tài khoản" disabled={busy}>
              {avatar}
              <span className="min-w-0 truncate">{name}</span>
            </Button>
          ) : (
            <Button variant="ghost" size="icon-lg" className="rounded-full" aria-label="Tài khoản" disabled={busy}>
              {avatar}
            </Button>
          )}
        </DropdownMenuTrigger>
        <DropdownMenuContent align={rail ? 'start' : 'end'} className="w-56">
          <DropdownMenuLabel>
            <span className="block truncate">{name}</span>
            {account?.email && <span className="block truncate font-normal">{account.email}</span>}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          {!account && (
            <DropdownMenuItem onSelect={() => void startSignIn(pathname)}>
              <LogInIcon />
              Đăng nhập lại
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => void askToLeave()}>
            <LogOutIcon />
            Đăng xuất
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <AlertDialog
        open={warnings !== null}
        onOpenChange={(open) => {
          if (!open) setWarnings(null)
        }}
      >
        <AlertDialogContent size="sm">
          <AlertDialogHeader>
            <AlertDialogTitle>Đăng xuất?</AlertDialogTitle>
            <AlertDialogDescription>{warnings?.join(' ')}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Thôi</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={() => void leave()}>
              Vẫn đăng xuất
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
