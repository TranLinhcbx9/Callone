import { CheckIcon, CloudUploadIcon, FileQuestionIcon } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { getJournalErrorMessage } from '@/modules/journal/api/errors'
import { ConnectCard } from '@/modules/journal/components/ConnectCard'
import { DateNav } from '@/modules/journal/components/DateNav'
import { JournalHeader } from '@/modules/journal/components/JournalHeader'
import { SavedPage } from '@/modules/journal/components/SavedPage'
import { draftTyped } from '@/modules/journal/domain/draft'
import { useAccount, useConnect, useDay, useDisconnect, useSaveEntry } from '@/modules/journal/hooks/useEntries'
import { useAuthDenied, useDraft, useSession } from '@/modules/journal/hooks/useJournalStore'
import { useToday } from '@/modules/journal/hooks/useToday'
import { journalPaths } from '@/modules/journal/paths'
import { journalStore } from '@/modules/journal/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { addDaysIso, formatIsoDate, isIsoDate } from '@/shared/lib/date'
import { env } from '@/shared/lib/env'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Notice } from '@/shared/ui/Notice'
import { PageBody } from '@/shared/ui/PageBody'
import { Spinner } from '@/shared/ui/Spinner'
import { BottomBar } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'
import { Textarea } from '@/shared/ui/textarea'

/** Màn viết: /journal là hôm nay, /journal/:date là một ngày đã qua. */
export function WritePage() {
  const { date: param } = useParams()
  const today = useToday()
  // /journal là "hôm nay". Để mở qua nửa đêm: còn chữ dở thì ở lại ngày cũ và báo, không thì sang ngày mới.
  const [page, setPage] = useState({ today, date: today })
  if (page.today !== today || (param !== undefined && page.date !== today)) {
    const unsaved = param === undefined && Boolean(journalStore.getDraft(page.date)?.text.trim())
    setPage({ today, date: unsaved ? page.date : today })
  }
  const date = param ?? page.date
  const valid = isIsoDate(date) && date <= today
  useDocumentTitle(valid && param ? `Nhật ký ${formatIsoDate(date)}` : 'Nhật ký')

  if (!valid) {
    return (
      <PageBody>
        <EmptyState
          className="pt-24"
          icon={<FileQuestionIcon />}
          title="Không tìm thấy trang"
          description="Không có nhật ký cho đường dẫn này."
          action={
            <Button variant="outline" asChild>
              <AppLink href={journalPaths.today()}>Viết hôm nay</AppLink>
            </Button>
          }
        />
      </PageBody>
    )
  }
  return (
    <WriteScreen
      key={date}
      date={date}
      today={today}
      backHref={param ? journalPaths.calendar() : '/'}
      onGoToday={param === undefined && date < today ? () => setPage({ today, date: today }) : null}
    />
  )
}

interface WriteScreenProps {
  date: string
  today: string
  backHref: string
  /** Khác null khi trang "hôm nay" còn đang ở ngày cũ vì có chữ chưa lưu. */
  onGoToday: (() => void) | null
}

function WriteScreen({ date, today, backHref, onGoToday }: WriteScreenProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const connected = useSession() !== null
  const configured = env.googleClientId !== null
  const draft = useDraft(date)
  const day = useDay(date)
  const save = useSaveEntry(date)
  const email = useAccount()
  const disconnect = useDisconnect()
  const connect = useConnect()
  const authDenied = useAuthDenied()
  const text = draft?.text ?? ''
  const { mutate, saving } = save

  // Bấm "Kết nối và lưu": đăng nhập xong quay về thì lưu luôn, không bắt bấm lần nữa.
  useEffect(() => {
    if (!connected || !journalStore.takeSaveRequest(date)) return
    if (journalStore.getDraft(date)?.text.trim()) mutate()
  }, [connected, date, mutate])

  function submit() {
    // Hỏi store lúc bấm: token có thể vừa hết hạn mà màn hình chưa vẽ lại.
    if (!journalStore.getSession()) connect(location.pathname, date)
    else mutate()
  }

  function write(value: string) {
    journalStore.setDraft(date, draftTyped(journalStore.getDraft(date), value))
    if (save.isError) save.reset()
  }

  return (
    <>
      <JournalHeader backHref={backHref} calendarHref={journalPaths.calendar()} email={email} onDisconnect={disconnect} />
      <PageBody padBottom className="flex flex-col gap-4 pt-3">
        <DateNav
          date={date}
          today={today}
          prevHref={journalPaths.day(addDaysIso(date, -1))}
          nextHref={date < today ? journalPaths.day(addDaysIso(date, 1)) : null}
          onPick={(picked) => void navigate(journalPaths.day(picked), { replace: true })}
        />

        {onGoToday && (
          <Notice
            action={
              <Button size="sm" variant="outline" onClick={onGoToday}>
                Viết hôm nay
              </Button>
            }
          >
            Đã sang ngày mới. Trang này vẫn là ngày {formatIsoDate(date, 'short')}.
          </Notice>
        )}

        {authDenied && !connected && (
          <Notice tone="warning">Chưa được cấp quyền Google Drive. Kết nối lại và đồng ý khi Google hỏi.</Notice>
        )}

        {!connected ? (
          <ConnectCard configured={configured} onConnect={() => connect(location.pathname, null)} />
        ) : day.data ? (
          <SavedPage blocks={day.data.blocks} link={day.data.link} />
        ) : day.isError ? (
          <Notice
            tone="warning"
            action={
              <Button size="sm" variant="outline" onClick={() => void day.refetch()}>
                Thử lại
              </Button>
            }
          >
            Không đọc được bài đã viết. {getJournalErrorMessage(day.error)}
          </Notice>
        ) : (
          <div aria-busy="true" className="flex flex-col gap-2">
            <span role="status" className="sr-only">
              Đang tải bài đã viết…
            </span>
            <Skeleton className="h-28 rounded-xl" />
          </div>
        )}

        {save.isError && (
          <Notice tone="danger">Chưa lưu được. {getJournalErrorMessage(save.error)} Chữ của bạn vẫn còn trong ô.</Notice>
        )}
        {save.data?.status === 'needs-trim' && (
          <Notice tone="warning">Đoạn lúc nãy đã được lưu rồi. Bỏ phần trùng trong ô (nếu có) rồi bấm Lưu.</Notice>
        )}

        <div>
          <Textarea
            value={text}
            onChange={(event) => write(event.target.value)}
            disabled={saving}
            aria-label="Viết nhật ký"
            placeholder={day.data?.blocks.length ? 'Viết thêm…' : 'Hôm nay của bạn thế nào?'}
            className="min-h-36 rounded-xl p-4 leading-7 md:leading-7"
          />
          {text !== '' && (
            <p className="mt-2 flex items-center gap-1.5 px-1 text-caption text-muted-foreground">
              <CheckIcon className="size-3.5" aria-hidden="true" />
              Nháp đã giữ trên máy
            </p>
          )}
        </div>
      </PageBody>

      <BottomBar>
        <Button size="lg" className="w-full" disabled={!configured || saving || text.trim() === ''} onClick={submit}>
          {saving ? <Spinner /> : <CloudUploadIcon />}
          {saving ? 'Đang lưu…' : !connected ? 'Kết nối và lưu' : save.isError ? 'Thử lưu lại' : 'Lưu vào Drive'}
        </Button>
      </BottomBar>
    </>
  )
}
