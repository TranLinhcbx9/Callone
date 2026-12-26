import { Volume2Icon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

/** Nút nghe phát âm. large: nút chính của câu hỏi nghe. */
export function SpeakButton({ onClick, large }: { onClick: () => void; large?: boolean }) {
  return (
    <Button
      type="button"
      variant="soft"
      size="icon"
      className={cn('rounded-full', large && 'size-20')}
      aria-label="Nghe phát âm"
      onClick={onClick}
    >
      <Volume2Icon className={large ? 'size-8' : 'size-5'} />
    </Button>
  )
}
