import type { CSSProperties } from 'react'
import { CheckIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import type { DayCell } from '@/modules/english/domain/week'
import { cn } from '@/shared/lib/utils'

export interface WeekStripProps {
  week: readonly DayCell[]
}

/** Bảy ngày của tuần này: ngày đã học có dấu, hôm nay có vòng màu nhấn. */
export function WeekStrip({ week }: WeekStripProps) {
  const studied = week.filter((day) => day.studied).length
  return (
    <div role="img" aria-label={`Tuần này đã học ${studied} ngày`} className="grid grid-cols-7">
      {week.map((day, index) => (
        <div key={day.date} className="en-rise flex flex-col items-center gap-1.5" style={{ '--i': index } as CSSProperties}>
          {/* Không qua cn: cn tưởng text-caption là màu chữ nên bỏ nó khi có màu theo sau. */}
          <span className={`text-caption font-medium ${day.isToday ? 'text-primary' : 'text-muted-foreground'}`}>{day.label}</span>
          <span
            className={cn(
              'flex size-9 items-center justify-center rounded-full',
              day.studied && 'bg-positive-soft text-positive',
              !day.studied && !day.isToday && !day.future && 'border border-input',
              day.isToday && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
              day.isToday && !day.studied && 'bg-card',
            )}
          >
            {day.studied && <CheckIcon className="size-[1.125rem]" strokeWidth={2.5} />}
            {day.isToday && !day.studied && <span className="size-1.5 rounded-full bg-primary" />}
            {day.future && <span className="size-1.5 rounded-full bg-input" />}
          </span>
        </div>
      ))}
    </div>
  )
}
