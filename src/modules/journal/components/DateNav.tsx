import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { formatIsoDate } from '@/shared/lib/date'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'

export interface DateNavProps {
  date: string
  today: string
  prevHref: string
  /** null khi đang ở hôm nay: không viết cho ngày chưa tới. */
  nextHref: string | null
  onPick: (date: string) => void
}

/** Tiêu đề ngày như đầu một trang sổ. Bấm vào ngày là mở lịch của máy. */
export function DateNav({ date, today, prevHref, nextHref, onPick }: DateNavProps) {
  const long = formatIsoDate(date, 'long')
  const comma = long.indexOf(',')
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon-lg" asChild>
        <AppLink href={prevHref} aria-label="Ngày trước" replace>
          <ChevronLeftIcon />
        </AppLink>
      </Button>
      <span className="relative rounded-lg px-3 py-0.5 text-center focus-within:ring-3 focus-within:ring-ring/30 hover:bg-accent/60">
        <span className="block text-headline font-semibold">{long.slice(0, comma)}</span>
        <span className="flex items-center justify-center gap-1.5 text-small text-muted-foreground">
          {long.slice(comma + 2)}
          <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
        </span>
        <input
          type="date"
          aria-label="Chọn ngày"
          className="absolute inset-0 size-full cursor-pointer opacity-0"
          value={date}
          min="2000-01-01"
          max={today}
          onClick={(event) => {
            // Trên máy tính bấm vào ô date không tự mở lịch.
            try {
              event.currentTarget.showPicker()
            } catch {
              // Trình duyệt cũ không có showPicker: vẫn gõ ngày được.
            }
          }}
          onChange={(event) => {
            const value = event.target.value
            if (value >= '2000-01-01' && value <= today) onPick(value)
          }}
        />
      </span>
      {nextHref ? (
        <Button variant="ghost" size="icon-lg" asChild>
          <AppLink href={nextHref} aria-label="Ngày sau" replace>
            <ChevronRightIcon />
          </AppLink>
        </Button>
      ) : (
        <Button variant="ghost" size="icon-lg" aria-label="Ngày sau" disabled>
          <ChevronRightIcon />
        </Button>
      )}
    </div>
  )
}
