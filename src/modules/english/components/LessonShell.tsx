import { useState, type ReactNode, type Ref } from 'react'
import { XIcon } from 'lucide-react'
import { ExitAnchor } from '@/modules/english/components/ExitLink'
import { ProgressBar } from '@/modules/english/components/ProgressBar'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export interface LessonShellProps {
  title: string
  backHref: string
  /** Có cả done lẫn total thì hiện vạch tiến độ. */
  done?: number
  total?: number
  /** Chữ ngắn ở bên phải tiêu đề, ví dụ "2/6". */
  subtitle?: string
  /** Khu trả lời hoặc nút, ở chân màn hình. Nơi dùng tự xếp hàng ngang hay dọc. */
  footer?: ReactNode
  /** Vùng cuộn, để cuộn tới bong bóng mới. */
  bodyRef?: Ref<HTMLDivElement>
  children: ReactNode
}

const COLUMN = 'mx-auto w-full max-w-(--app-column) px-4 md:px-6'

/**
 * Khung một màn bài học: cột cao đúng màn hình gồm header, vùng nội dung tự cuộn và khu chân.
 * Khu chân nằm trong dòng chảy (không fixed) nên dù cao tới đâu cũng không che nội dung.
 */
export function LessonShell({ title, backHref, done, total, subtitle, footer, bodyRef, children }: LessonShellProps) {
  // Trang không cuộn, chỉ vùng nội dung cuộn, nên không dùng useScrolled (nghe theo window) được.
  const [scrolled, setScrolled] = useState(false)

  return (
    <div className="flex h-dvh flex-col overflow-hidden">
      <header
        className={cn(
          'shrink-0 border-b bg-background pt-safe transition-colors duration-200',
          scrolled ? 'border-border' : 'border-transparent',
        )}
      >
        <div className="mx-auto flex min-h-14 w-full max-w-(--app-column) items-center gap-1 pr-4 pl-2 md:pr-6">
          <Button variant="ghost" size="icon-lg" asChild>
            <ExitAnchor href={backHref} aria-label="Đóng">
              <XIcon />
            </ExitAnchor>
          </Button>
          <h1 className="min-w-0 flex-1 truncate text-title font-semibold">{title}</h1>
          {subtitle && <p className="tnum max-w-[45%] shrink-0 truncate text-small text-muted-foreground">{subtitle}</p>}
        </div>
        {done !== undefined && total !== undefined && (
          <div className={cn(COLUMN, 'pb-2')}>
            <ProgressBar done={done} total={total} />
          </div>
        )}
      </header>

      <div
        ref={bodyRef}
        onScroll={(event) => setScrolled(event.currentTarget.scrollTop > 4)}
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain"
      >
        <div className={cn(COLUMN, 'flex min-h-full flex-col py-5')}>{children}</div>
      </div>

      {footer && (
        <footer className="max-h-[65dvh] shrink-0 overflow-x-hidden overflow-y-auto overscroll-contain border-t border-border bg-background pb-safe">
          <div className={cn(COLUMN, 'py-3')}>{footer}</div>
        </footer>
      )}
    </div>
  )
}
