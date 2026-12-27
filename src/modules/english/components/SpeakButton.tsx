import { Volume2Icon } from 'lucide-react'
import '@/modules/english/motion.css'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export interface SpeakButtonProps {
  onClick: () => void
  /** Nút chính của câu hỏi nghe. */
  large?: boolean
  /** Đang đọc: viền màu nhấn và vòng nhịp lan ra. */
  speaking?: boolean
  label?: string
}

/** Nút nghe phát âm. */
export function SpeakButton({ onClick, large, speaking, label = 'Nghe phát âm' }: SpeakButtonProps) {
  return (
    <Button
      type="button"
      variant="soft"
      size="icon"
      className={cn('relative rounded-full', large && 'size-20', speaking && 'en-ripple border-primary/50')}
      aria-label={label}
      onClick={onClick}
    >
      <Volume2Icon className={large ? 'size-8' : 'size-5'} />
    </Button>
  )
}
