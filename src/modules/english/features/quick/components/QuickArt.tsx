import { CheckIcon, Volume2Icon, ZapIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { ProgressRing } from '@/modules/english/components/ProgressRing'

/** Hình ở màn bắt đầu: mặt đồng hồ tự vẽ, tia chớp, một câu nghe được và một câu đáp. */
export function QuickArt() {
  return (
    <div aria-hidden="true" className="relative mx-auto w-fit px-6 py-2">
      <ProgressRing value={10} max={10} size={128}>
        <ZapIcon className="size-14 fill-primary-soft text-primary" />
      </ProgressRing>
      <span className="en-bubble absolute top-0 left-0 flex h-10 w-14 items-center justify-center text-muted-foreground origin-bottom-left rounded-2xl rounded-bl-md border border-border bg-card shadow-xs">
        <Volume2Icon className="size-5" />
      </span>
      <span className="en-bubble absolute right-0 bottom-0 flex h-10 w-14 items-center justify-center text-primary-soft-foreground origin-bottom-right rounded-2xl rounded-br-md bg-primary-soft">
        <CheckIcon className="size-5" />
      </span>
    </div>
  )
}
