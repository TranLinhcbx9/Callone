import { TimerIcon } from 'lucide-react'
import { ANSWER_MS, WARN_MS } from '@/modules/english/features/quick/domain/round'

export interface TimerBarProps {
  /** Số ms còn lại. */
  left: number
  timedOut: boolean
  /** Đang dừng (nghe lại hoặc app bị ẩn). */
  held: boolean
}

/** Vạch giờ. Chỉ để nhìn: đọc số giây liên tục sẽ át mất câu cần nghe. */
export function TimerBar({ left, timedOut, held }: TimerBarProps) {
  const warm = timedOut || left <= WARN_MS
  return (
    <div
      aria-hidden="true"
      className={`flex items-center gap-2 transition-opacity ${warm ? 'text-warning' : 'text-muted-foreground'} ${held ? 'opacity-60' : ''}`}
    >
      <TimerIcon className="size-4 shrink-0" />
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
        <div
          className={`h-full w-full origin-left transition-transform duration-100 ease-linear ${warm ? 'bg-warning' : 'bg-primary'}`}
          style={{ transform: `scaleX(${left / ANSWER_MS})` }}
        />
      </div>
      <span className="tnum min-w-16 shrink-0 text-right text-small font-medium">
        {timedOut ? 'Hết giờ' : `${Math.ceil(left / 1000)} giây`}
      </span>
    </div>
  )
}
