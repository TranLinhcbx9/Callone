import { Volume2Icon } from 'lucide-react'
import '@/modules/english/motion.css'
import type { Line } from '@/modules/english/content/types'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { MemberAvatar } from '@/shared/ui/MemberAvatar'

export interface ChatBubbleProps {
  side: 'them' | 'you'
  /** Tên người kia, hiện phía trên bong bóng. */
  name?: string
  line?: Line
  /** Ba chấm thay cho câu. Tắt đi thì câu hiện ra trong chính bong bóng đó. */
  typing?: boolean
  showVi?: boolean
  /** Có thì hiện nút "Nghĩa". */
  onToggleVi?: () => void
  /** Có thì hiện nút loa. */
  onSpeak?: () => void
  speaking?: boolean
}

/** Một câu trong khung chat: người kia bên trái nền thẻ, bạn bên phải nền nhấn nhạt. */
export function ChatBubble({ side, name, line, typing, showVi, onToggleVi, onSpeak, speaking }: ChatBubbleProps) {
  const you = side === 'you'
  const shown = typing ? undefined : line

  return (
    <div className={cn('flex flex-col gap-1.5', you ? 'items-end' : 'items-start')}>
      {name && !you && (
        <p className="flex items-center gap-1.5 px-1 text-caption font-medium text-muted-foreground">
          <MemberAvatar name={name} size="xs" />
          {name}
        </p>
      )}
      <div
        className={cn(
          'en-bubble max-w-[85%] rounded-2xl border px-3.5 pt-2.5 transition-colors duration-200 md:max-w-[70%]',
          you
            ? 'origin-bottom-right rounded-br-md border-transparent bg-primary-soft text-primary-soft-foreground'
            : 'origin-bottom-left rounded-bl-md border-border bg-card shadow-xs',
          speaking && shown && 'border-primary',
          // Hàng nút cao 40px đã có khoảng thở của nó.
          !(shown && (onToggleVi || onSpeak)) && 'pb-2.5',
        )}
      >
        {shown ? (
          <>
            {you && <span className="sr-only">Bạn: </span>}
            <p lang="en" className="text-body break-words">
              {shown.en}
            </p>
            {showVi && <p className="en-rise mt-1 text-small opacity-80">{shown.vi}</p>}
            {(onToggleVi || onSpeak) && (
              <div className="-ml-2.5 flex items-center">
                {onToggleVi && (
                  <Button
                    type="button"
                    variant="ghost"
                    aria-expanded={Boolean(showVi)}
                    onClick={onToggleVi}
                    className="px-2.5 text-current opacity-80 hover:bg-foreground/5 hover:text-current aria-expanded:bg-transparent dark:hover:bg-foreground/10"
                  >
                    {/* Cỡ chữ đặt ở đây vì cn trong Button bỏ text-small khi đứng cạnh text-current. */}
                    <span className="text-small">Nghĩa</span>
                  </Button>
                )}
                {onSpeak && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label="Nghe câu này"
                    onClick={onSpeak}
                    className="rounded-full text-current hover:bg-foreground/5 hover:text-current dark:hover:bg-foreground/10"
                  >
                    <span className={cn('relative flex size-7 items-center justify-center rounded-full', speaking && 'en-ripple text-primary')}>
                      <Volume2Icon />
                    </span>
                  </Button>
                )}
              </div>
            )}
          </>
        ) : (
          // Ba chấm chỉ để nhìn: trình đọc màn hình chờ câu thật.
          <div aria-hidden="true" className="en-typing flex h-[1.4rem] items-center gap-1.5 px-0.5">
            <span className="size-2 rounded-full bg-muted-foreground" />
            <span className="size-2 rounded-full bg-muted-foreground" />
            <span className="size-2 rounded-full bg-muted-foreground" />
          </div>
        )}
      </div>
    </div>
  )
}
