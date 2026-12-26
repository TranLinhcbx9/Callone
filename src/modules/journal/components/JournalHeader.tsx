import { LogOutIcon, NotebookTextIcon } from 'lucide-react'
import { AppLink } from '@/shared/ui/AppLink'
import { MemberAvatar } from '@/shared/ui/MemberAvatar'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'

export interface JournalHeaderProps {
  backHref: string
  calendarHref: string
  /** null: chưa từng kết nối, không hiện menu tài khoản. */
  email: string | null
  onDisconnect: () => void
}

export function JournalHeader({ backHref, calendarHref, email, onDisconnect }: JournalHeaderProps) {
  return (
    <PageHeader
      title="Nhật ký"
      backHref={backHref}
      actions={
        <>
          <Button variant="ghost" size="icon-lg" asChild>
            <AppLink href={calendarHref} aria-label="Các ngày đã viết">
              <NotebookTextIcon />
            </AppLink>
          </Button>
          {email && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-lg" aria-label="Tài khoản Google">
                  <MemberAvatar name={email} size="sm" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <span className="block text-caption text-muted-foreground">Lưu vào Drive của</span>
                  <span className="block truncate text-body font-medium text-foreground">{email}</span>
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={onDisconnect}>
                  <LogOutIcon />
                  Ngắt kết nối
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      }
    />
  )
}
