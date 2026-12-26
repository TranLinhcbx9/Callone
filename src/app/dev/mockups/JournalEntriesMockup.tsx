import { ChevronLeftIcon, ChevronRightIcon, PenLineIcon } from 'lucide-react'
import { JOURNAL_DAYS, JOURNAL_TODAY } from '@/app/dev/mockups/journalFixtures'
import { formatIsoDate } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { AppLink } from '@/shared/ui/AppLink'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { FloatingAction } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'

const SHORT_WEEKDAYS = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7']

/** Ô lịch nhỏ: số ngày to, thứ viết tắt. Ngày còn nháp chưa lưu tô màu cảnh báo. */
function DayBlock({ date, unsaved }: { date: string; unsaved?: boolean }) {
  return (
    <span
      className={cn(
        'flex size-11 flex-col items-center justify-center rounded-xl',
        unsaved ? 'bg-warning-soft text-warning' : 'bg-primary-soft text-primary-soft-foreground',
      )}
    >
      <span className="tnum text-title leading-none font-semibold">{date.slice(8)}</span>
      <span className="mt-1 text-[0.625rem] leading-none font-medium">
        {SHORT_WEEKDAYS[new Date(`${date}T00:00:00Z`).getUTCDay()]}
      </span>
    </span>
  )
}

/** Danh sách các ngày đã viết trong một tháng. */
export function JournalEntriesMockup() {
  return (
    <>
      <PageHeader title="Đã viết" backHref="/dev/mockups/journal-write" />
      <PageBody padBottom className="flex flex-col gap-4 pt-3">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="icon-lg" aria-label="Tháng trước">
            <ChevronLeftIcon />
          </Button>
          <div className="text-center">
            <p className="text-title font-semibold">Tháng 12, 2026</p>
            <p className="text-small text-muted-foreground">{JOURNAL_DAYS.length} ngày đã viết</p>
          </div>
          <Button variant="ghost" size="icon-lg" aria-label="Tháng sau" disabled>
            <ChevronRightIcon />
          </Button>
        </div>

        <ListGroup>
          {JOURNAL_DAYS.map(({ date, unsaved }) => (
            <ListRow
              key={date}
              leading={<DayBlock date={date} unsaved={unsaved} />}
              title={formatIsoDate(date, 'long').split(',')[0]}
              subtitle={
                unsaved ? (
                  <span className="text-warning">Có nháp chưa lưu</span>
                ) : date === JOURNAL_TODAY ? (
                  'Hôm nay'
                ) : undefined
              }
              href="/dev/mockups/journal-write"
              chevron
            />
          ))}
        </ListGroup>
      </PageBody>

      <FloatingAction>
        <Button size="lg" className="rounded-full px-5 shadow-md" asChild>
          <AppLink href="/dev/mockups/journal-write">
            <PenLineIcon />
            Viết hôm nay
          </AppLink>
        </Button>
      </FloatingAction>
    </>
  )
}
