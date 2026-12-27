import { MicOffIcon, PauseIcon } from 'lucide-react'
import { useId, type ReactNode, type Ref } from 'react'
import '@/modules/english/motion.css'
import type { MicProblem } from '@/modules/english/features/speak/audio/recorder'
import { Button } from '@/shared/ui/button'

const MESSAGES: Record<MicProblem, string> = {
  blocked: 'Micro đang bị chặn. Mở cài đặt của trình duyệt hoặc điện thoại, cho phép micro rồi thử lại.',
  missing: 'Không tìm thấy micro.',
  busy: 'Micro đang bận, có thể do cuộc gọi. Thử lại sau.',
  unsupported: 'Trình duyệt này không ghi âm được. Thử mở bằng Safari hoặc Chrome.',
}

export interface ProblemFooterProps {
  kind: MicProblem | 'silent' | 'paused'
  primaryRef?: Ref<HTMLButtonElement>
  onPrimary: () => void
  /** Các nút phụ. */
  children: ReactNode
}

/** Lượt đang đứng lại: lỗi micro, chưa nghe thấy gì, hoặc bị ngắt giữa chừng. */
export function ProblemFooter({ kind, primaryRef, onPrimary, children }: ProblemFooterProps) {
  const messageId = useId()
  const paused = kind === 'paused'
  const Icon = paused ? PauseIcon : MicOffIcon
  const message = paused ? 'Đã tạm dừng' : kind === 'silent' ? 'Mình chưa thu được tiếng bạn.' : MESSAGES[kind]
  const primary = paused ? 'Tiếp tục' : kind === 'silent' ? 'Nói lại' : 'Thử lại'

  return (
    <div className="en-card-in flex flex-col gap-2 text-center">
      <span aria-hidden="true" className="mx-auto flex size-11 items-center justify-center rounded-full bg-muted text-muted-foreground">
        <Icon className="size-5" />
      </span>
      <p id={messageId} className="text-body font-medium">
        {message}
      </p>
      {/* Focus nhảy thẳng vào nút: nối lời giải thích để trình đọc màn hình đọc cả lý do. */}
      <Button ref={primaryRef} aria-describedby={messageId} type="button" size="lg" onClick={onPrimary}>
        {primary}
      </Button>
      {children}
    </div>
  )
}
