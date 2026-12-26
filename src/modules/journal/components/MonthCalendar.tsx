import { formatIsoDate } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { AppLink } from '@/shared/ui/AppLink'

const WEEKDAYS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN']

export interface MonthCalendarProps {
  /** Ô lịch từ monthGrid: ngày YYYY-MM-DD hoặc null cho ô trống. */
  cells: (string | null)[]
  today: string
  written: ReadonlySet<string>
  drafts: ReadonlySet<string>
  getHref: (date: string) => string
}

export function MonthCalendar({ cells, today, written, drafts, getHref }: MonthCalendarProps) {
  return (
    <div className="rounded-xl border border-border bg-card p-2 shadow-xs">
      <div aria-hidden="true" className="grid grid-cols-7 py-1 text-center text-caption text-muted-foreground">
        {WEEKDAYS.map((weekday) => (
          <span key={weekday}>{weekday}</span>
        ))}
      </div>
      <ul className="grid grid-cols-7 gap-y-1">
        {cells.map((date, index) => {
          if (!date) return <li key={index} aria-hidden="true" />
          const draft = drafts.has(date)
          const done = written.has(date)
          const face = (
            <>
              <span className="text-body leading-none">{Number(date.slice(8))}</span>
              <span className={cn('size-1.5 rounded-full', done ? 'bg-primary' : 'bg-transparent')} />
            </>
          )
          const shape = 'flex size-11 flex-col items-center justify-center gap-1 rounded-full'
          return (
            <li key={date} className="flex justify-center">
              {date > today ? (
                <span className={cn(shape, 'text-muted-foreground/50')}>{face}</span>
              ) : (
                <AppLink
                  href={getHref(date)}
                  aria-label={`${formatIsoDate(date)}${draft ? ', có nháp chưa lưu' : done ? ', đã viết' : ''}`}
                  aria-current={date === today ? 'date' : undefined}
                  className={cn(
                    shape,
                    'outline-none transition-colors hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/30',
                    done && 'font-semibold',
                    draft && 'bg-warning-soft text-warning',
                    date === today && 'ring-2 ring-primary',
                  )}
                >
                  {face}
                </AppLink>
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
