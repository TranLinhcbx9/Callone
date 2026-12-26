import { CalendarDaysIcon, ChevronLeftIcon, ChevronRightIcon, ExternalLinkIcon, LogOutIcon, NotebookTextIcon } from 'lucide-react'
import { JOURNAL_ACCOUNT, JOURNAL_TODAY, type JournalBlock } from '@/app/dev/mockups/journalFixtures'
import { formatIsoDate } from '@/shared/lib/date'
import { AppLink } from '@/shared/ui/AppLink'
import { MemberAvatar } from '@/shared/ui/MemberAvatar'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from '@/shared/ui/dropdown-menu'

/** Header của màn viết: vào danh sách "Đã viết", và tài khoản Google nếu đã kết nối. */
export function JournalHeader({ connected, onDisconnect }: { connected: boolean; onDisconnect?: () => void }) {
  return (
    <PageHeader
      title="Nhật ký"
      backHref="/dev/mockups"
      actions={
        <>
          <Button variant="ghost" size="icon-lg" asChild>
            <AppLink href="/dev/mockups/journal-entries" aria-label="Các ngày đã viết">
              <NotebookTextIcon />
            </AppLink>
          </Button>
          {connected && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-lg" aria-label="Tài khoản Google">
                  <MemberAvatar name={JOURNAL_ACCOUNT} size="sm" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-60">
                <DropdownMenuLabel className="font-normal">
                  <span className="block text-caption text-muted-foreground">Lưu vào Drive của</span>
                  <span className="block text-body font-medium text-foreground">{JOURNAL_ACCOUNT}</span>
                </DropdownMenuLabel>
                <DropdownMenuItem onSelect={onDisconnect}>
                  <LogOutIcon />
                  Ngắt kết nối
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </>
      }
    />
  )
}

/** Tiêu đề ngày như đầu một trang sổ. Bấm vào ngày là mở lịch. */
export function JournalDate({ date = JOURNAL_TODAY }: { date?: string }) {
  const long = formatIsoDate(date, 'long')
  const comma = long.indexOf(',')
  return (
    <div className="flex items-center justify-between gap-2">
      <Button variant="ghost" size="icon-lg" aria-label="Ngày trước">
        <ChevronLeftIcon />
      </Button>
      <button
        type="button"
        className="rounded-lg px-3 py-0.5 text-center outline-none hover:bg-accent/60 focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        <span className="block text-headline font-semibold">{long.slice(0, comma)}</span>
        <span className="flex items-center justify-center gap-1.5 text-small text-muted-foreground">
          {long.slice(comma + 2)}
          <CalendarDaysIcon className="size-3.5" aria-hidden="true" />
        </span>
      </button>
      <Button variant="ghost" size="icon-lg" aria-label="Ngày sau" disabled={date >= JOURNAL_TODAY}>
        <ChevronRightIcon />
      </Button>
    </div>
  )
}

/** Các đoạn đã lưu trong ngày, chỉ đọc, như một trang sổ có ghi giờ. */
export function SavedPage({ blocks }: { blocks: JournalBlock[] }) {
  return (
    <section aria-label="Đã lưu trong ngày" className="rounded-xl border border-border bg-card shadow-xs">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <h2 className="text-small font-medium text-muted-foreground">Đã lưu trên Drive</h2>
        <span className="flex items-center gap-1 text-small font-medium text-primary">
          Mở trong Docs
          <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
        </span>
      </div>
      <ol className="divide-y divide-border px-4">
        {blocks.map((block, index) => (
          <li key={index} className="py-3">
            <p className="tnum text-caption font-semibold text-primary">{block.time}</p>
            <p className="mt-1 text-body leading-relaxed whitespace-pre-wrap">{block.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
