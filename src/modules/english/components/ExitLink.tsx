import type { ComponentProps, ReactNode } from 'react'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'

/** Liên kết về trang cha mà không làm lịch sử dài thêm: Back không mở lại bài vừa xong. Chưa có kiểu dáng. */
export function ExitAnchor({ href, ...props }: Omit<ComponentProps<typeof AppLink>, 'onClick'>) {
  const goBack = useGoBack(href)
  return (
    <AppLink
      href={href}
      {...props}
      onClick={(event) => {
        // Bấm kèm Ctrl, Cmd, Shift hay chuột giữa là mở tab mới: để trình duyệt tự xử lý.
        if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
        event.preventDefault()
        goBack()
      }}
    />
  )
}

export interface ExitLinkProps {
  href: string
  variant?: 'default' | 'outline'
  className?: string
  children: ReactNode
}

/** Nút lớn ở chân bài học, đưa về trang cha. */
export function ExitLink({ href, variant = 'default', className, children }: ExitLinkProps) {
  return (
    <Button variant={variant} size="lg" className={className} asChild>
      <ExitAnchor href={href}>{children}</ExitAnchor>
    </Button>
  )
}
