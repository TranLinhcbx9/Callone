import { ChevronLeftIcon, ChevronRightIcon, PenLineIcon } from 'lucide-react'
import { useMemo } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { getJournalErrorMessage } from '@/modules/journal/api/errors'
import { ConnectCard } from '@/modules/journal/components/ConnectCard'
import { MonthCalendar } from '@/modules/journal/components/MonthCalendar'
import { formatMonth, isMonth, monthOf, shiftMonth } from '@/modules/journal/domain/entry'
import { currentStreak, longestStreak, monthGrid, monthProgress } from '@/modules/journal/domain/stats'
import { useConnect, useEntries } from '@/modules/journal/hooks/useEntries'
import { useDraftDates, useSession } from '@/modules/journal/hooks/useJournalStore'
import { journalPaths } from '@/modules/journal/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { todayIsoDate } from '@/shared/lib/date'
import { env } from '@/shared/lib/env'
import { AppLink } from '@/shared/ui/AppLink'
import { Notice } from '@/shared/ui/Notice'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { FloatingAction } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

/** Lịch một tháng: ngày đã viết, ngày còn nháp, chuỗi ngày viết liền. */
export function CalendarPage() {
  useDocumentTitle('Đã viết')
  const location = useLocation()
  const today = todayIsoDate()
  const [params, setParams] = useSearchParams()
  const requested = params.get('month')
  const month = isMonth(requested) && requested <= monthOf(today) ? requested : monthOf(today)
  const connected = useSession() !== null
  const connect = useConnect()
  const entries = useEntries()
  const draftDates = useDraftDates()
  const written = useMemo(() => new Set(entries.data?.map((entry) => entry.date)), [entries.data])
  const drafts = useMemo(() => new Set(draftDates), [draftDates])
  const progress = monthProgress(written, month, today)

  const show = (next: string) => setParams(next === monthOf(today) ? {} : { month: next }, { replace: true })

  return (
    <>
      <PageHeader title="Đã viết" backHref={journalPaths.today()} />
      <PageBody padBottom className="flex flex-col gap-4 pt-3">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="icon-lg" aria-label="Tháng trước" onClick={() => show(shiftMonth(month, -1))}>
            <ChevronLeftIcon />
          </Button>
          <h2 className="text-title font-semibold">{formatMonth(month)}</h2>
          <Button
            variant="ghost"
            size="icon-lg"
            aria-label="Tháng sau"
            disabled={month >= monthOf(today)}
            onClick={() => show(shiftMonth(month, 1))}
          >
            <ChevronRightIcon />
          </Button>
        </div>

        {connected &&
          (entries.data ? (
            <p className="flex flex-wrap justify-center gap-x-2 text-small text-muted-foreground">
              <strong className="font-semibold text-foreground">{currentStreak(written, today)} ngày liền</strong>
              <span aria-hidden="true">·</span>
              <span>kỷ lục {longestStreak(written)}</span>
              <span aria-hidden="true">·</span>
              <span>
                {progress.written}/{progress.elapsed} ngày đã viết
              </span>
            </p>
          ) : entries.isError ? (
            <Notice
              tone="warning"
              action={
                <Button size="sm" variant="outline" onClick={() => void entries.refetch()}>
                  Thử lại
                </Button>
              }
            >
              Không tải được các ngày đã viết. {getJournalErrorMessage(entries.error)}
            </Notice>
          ) : (
            <Skeleton className="mx-auto h-5 w-56" />
          ))}

        <MonthCalendar
          cells={monthGrid(month)}
          today={today}
          written={written}
          drafts={drafts}
          getHref={(date) => journalPaths.day(date)}
        />

        {!connected && (
          <ConnectCard
            configured={env.googleClientId !== null}
            onConnect={() => connect(location.pathname + location.search, null)}
          />
        )}
      </PageBody>

      <FloatingAction>
        <Button size="lg" className="rounded-full px-5 shadow-md" asChild>
          <AppLink href={journalPaths.today()}>
            <PenLineIcon />
            Viết hôm nay
          </AppLink>
        </Button>
      </FloatingAction>
    </>
  )
}
