/**
 * Trang module Quán ăn: danh sách của mình (máy này giữ link sửa), danh sách được gửi (link xem đã mở), tạo danh sách
 * mới và dán link nhận từ nơi khác. Tên và đường vào lấy từ máy nên hiện được ngay, số quán hỏi server sau.
 */
import { useQueryClient } from '@tanstack/react-query'
import { AlertCircleIcon, ClipboardPasteIcon, EyeIcon, LinkIcon, PlusIcon, UtensilsCrossedIcon } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { PL_LIMITS, TOKEN_PATTERN } from '@/modules/places/api/contract'
import { getPlacesErrorMessage } from '@/modules/places/api/errors'
import { charLength, cleanText } from '@/modules/places/domain/text'
import type { ListSummary } from '@/modules/places/domain/types'
import { useMyLists } from '@/modules/places/hooks/useAccount'
import { listQueryOptions, useListSummaries } from '@/modules/places/hooks/useList'
import { rememberOpenedList, useForgetList, useSavedLists } from '@/modules/places/hooks/useLocalState'
import { useCreateList } from '@/modules/places/hooks/useMutations'
import { usePendingRecovery } from '@/modules/places/hooks/usePendingRecovery'
import { MyProfile } from '@/modules/places/pages/account/MyProfile'
import { PeopleSection } from '@/modules/places/pages/account/PeopleSection'
import { SignInButton } from '@/modules/places/pages/account/SignInButton'
import { groupSavedLists, type HomeRow } from '@/modules/places/pages/home/groupSavedLists'
import { parseShareLink, placesPaths } from '@/modules/places/paths'
import { placesStore, type SavedList } from '@/modules/places/storage'
import { useAuth } from '@/shared/hooks/useAuth'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Field } from '@/shared/ui/Field'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { Notice } from '@/shared/ui/Notice'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'
import { Section } from '@/shared/ui/Section'
import { Spinner } from '@/shared/ui/Spinner'
import { FloatingAction } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Skeleton } from '@/shared/ui/skeleton'

type Overlay = 'none' | 'create' | 'paste'

export function PlacesHomePage() {
  useDocumentTitle('Quán ăn')
  const navigate = useNavigate()
  const location = useLocation()
  const saved = useSavedLists()
  // Hỏi cả link xem cất bên link sửa: link sửa đã bị đổi ở máy khác thì danh sách vẫn mở được bằng link xem đó.
  const tokens = useMemo(
    () => saved.flatMap(({ token, viewToken }) => (viewToken === undefined ? [token] : [token, viewToken])),
    [saved],
  )
  const summaries = useListSummaries(tokens)
  const recovery = usePendingRecovery()
  const forgetList = useForgetList()
  const auth = useAuth()
  const signedOut = auth.status === 'signed-out'
  // Nạp danh sách của tài khoản vào máy, kể cả cái vừa tạo ở máy khác.
  useMyLists()

  // Trang "không tìm thấy" (hay trang của chủ khi máy thiếu link sửa) gửi về đây kèm cờ này để mở sẵn hộp dán link.
  const wantsPaste = (location.state as { pasteLink?: unknown } | null)?.pasteLink === true
  const [overlay, setOverlay] = useState<Overlay>(wantsPaste ? 'paste' : 'none')
  useEffect(() => {
    // Gỡ cờ khỏi lịch sử, không thì lần sau quay lại trang này hộp lại tự bật.
    if (wantsPaste) void navigate(location.pathname, { replace: true })
  }, [wantsPaste, location.pathname, navigate])
  const closeOverlay = (open: boolean) => {
    if (!open) setOverlay('none')
  }

  const byToken = useMemo(() => new Map((summaries.data ?? []).map((item) => [item.token, item])), [summaries.data])
  // Chỉ kết luận "không mở được" khi server đã trả lời đúng cho tập link này và không còn lần đổi link nào đang hỏi.
  const answered = summaries.isSuccess && !summaries.isPlaceholderData && !recovery.checking
  const { own, received, dead } = groupSavedLists(saved, {
    answered,
    // Mục mở bằng tài khoản (token là id) không bao giờ là "link đã chết": phiên hết hạn thì server cũng không trả,
    // còn danh sách đã xóa thì lần nạp pl_my_lists tự bỏ.
    usable: (token) => byToken.has(token) || !TOKEN_PATTERN.test(token),
    // Còn lần đổi link sửa đang chờ thì danh sách có thể vẫn sống dưới link mới, không bao giờ xếp vào phần bỏ đi.
    rotating: (listId) => placesStore.getPendingEditRotation(listId) !== null,
  })
  const counting = !answered && !summaries.isError
  const empty = saved.length === 0

  const section = (title: string, rows: readonly HomeRow[]) =>
    rows.length > 0 && (
      <Section title={title} count={rows.length}>
        <ListGroup>
          {rows.map((row) => (
            <SavedListRow key={row.list.listId} row={row} summary={byToken.get(row.token)} counting={counting} />
          ))}
        </ListGroup>
      </Section>
    )

  return (
    <>
      <PageHeader title="Quán ăn" subtitle="Quán đã ăn và muốn thử" backHref="/" />
      <PageBody padBottom={!empty} className="flex flex-col gap-8">
        <PeopleSection />
        {auth.status === 'signed-in' && <MyProfile />}
        {empty ? (
          // Đang hỏi server về một lần tạo còn dở: đừng nháy "Chưa có danh sách nào".
          recovery.checking ? (
            <div aria-busy="true">
              <span role="status" className="sr-only">
                Đang tải danh sách…
              </span>
              <Skeleton className="h-16 w-full rounded-xl" />
            </div>
          ) : (
            <EmptyState
              icon={<UtensilsCrossedIcon />}
              title="Chưa có danh sách nào"
              description={
                signedOut
                  ? 'Đăng nhập để tạo danh sách quán của bạn, hoặc dán link bạn bè gửi.'
                  : 'Tạo danh sách quán của bạn, hoặc dán link bạn bè gửi.'
              }
              action={
                signedOut ? (
                  <SignInButton />
                ) : (
                  <Button size="lg" disabled={auth.status === 'loading'} onClick={() => setOverlay('create')}>
                    <PlusIcon />
                    Tạo danh sách
                  </Button>
                )
              }
              secondaryAction={
                <Button variant="outline" onClick={() => setOverlay('paste')}>
                  <LinkIcon />
                  Dán link
                </Button>
              }
            />
          )
        ) : (
          <>
            {summaries.isError && !summaries.data && (
              <Notice
                tone="warning"
                action={
                  // App cũ hơn server thì gọi lại vẫn lỗi, mà app đã cài trên iPhone không có nút tải lại.
                  summaries.error.kind === 'outdated' ? (
                    <Button variant="outline" onClick={() => window.location.reload()}>
                      Tải lại trang
                    </Button>
                  ) : (
                    <Button variant="outline" onClick={() => void summaries.refetch()}>
                      Thử lại
                    </Button>
                  )
                }
              >
                {getPlacesErrorMessage(summaries.error)}
              </Notice>
            )}
            {section('Danh sách của bạn', own)}
            {section('Được gửi cho bạn', received)}
            {dead.length > 0 && (
              <Section
                title="Không còn mở được"
                count={dead.length}
                description="Link đã được đổi hoặc danh sách đã bị xóa. Có link mới thì bấm Dán link."
              >
                <ListGroup>
                  {dead.map(({ list }) => (
                    <DeadListRow key={list.listId} list={list} onForget={() => forgetList(list.listId)} />
                  ))}
                </ListGroup>
              </Section>
            )}
            <div className="flex flex-col items-start gap-2 px-1">
              <Button variant="outline" onClick={() => setOverlay('paste')}>
                <LinkIcon />
                Dán link
              </Button>
              <p className="text-small text-muted-foreground">Thêm link sửa hoặc link xem nhận từ nơi khác.</p>
            </div>
            {signedOut && (
              <div className="flex flex-col items-start gap-2 px-1">
                <SignInButton variant="outline" />
                <p className="text-small text-muted-foreground">Đăng nhập để tạo danh sách quán của bạn.</p>
              </div>
            )}
          </>
        )}
      </PageBody>

      {!empty && auth.status === 'signed-in' && (
        <FloatingAction>
          <Button size="lg" className="rounded-full px-5 shadow-md" onClick={() => setOverlay('create')}>
            <PlusIcon />
            Tạo danh sách
          </Button>
        </FloatingAction>
      )}

      {/* Hai hộp nằm ngoài mọi nhánh trên: danh sách vừa tạo làm trang đổi nhánh mà hộp không bị dựng lại. */}
      <CreateListDialog open={overlay === 'create' && !signedOut} onOpenChange={closeOverlay} />
      <PasteLinkDialog open={overlay === 'paste'} onOpenChange={closeOverlay} />
    </>
  )
}

function RowIcon({ children }: { children: ReactNode }) {
  return (
    <span
      aria-hidden="true"
      className="flex size-10 items-center justify-center rounded-xl bg-muted text-muted-foreground [&_svg]:size-5"
    >
      {children}
    </span>
  )
}

interface SavedListRowProps {
  row: HomeRow
  summary: ListSummary | undefined
  /** Còn đang đợi số quán. */
  counting: boolean
}

function SavedListRow({ row: { list, role, token }, summary, counting }: SavedListRowProps) {
  const owned = role === 'edit'
  let count: ReactNode = null
  if (summary) count = <span className="tnum">{summary.placeCount} quán</span>
  else if (counting) {
    count = <span aria-hidden="true" className="inline-block h-3 w-12 animate-pulse rounded bg-muted align-middle" />
  }

  return (
    <ListRow
      // Danh sách của mình đi thẳng vào trang của chủ, địa chỉ không mang khóa.
      href={owned ? placesPaths.owner(list.listId) : placesPaths.shared(token)}
      leading={<RowIcon>{owned ? <UtensilsCrossedIcon /> : <EyeIcon />}</RowIcon>}
      title={summary?.title ?? list.title}
      wrapTitle
      subtitle={count}
      chevron
    />
  )
}

function DeadListRow({ list, onForget }: { list: SavedList; onForget: () => void }) {
  return (
    <ListRow
      leading={
        <RowIcon>
          <LinkIcon />
        </RowIcon>
      }
      title={list.title}
      wrapTitle
      // Ngắn để không bị cắt cạnh nút ở màn 360px; lý do đã nói ở đầu phần.
      subtitle={list.role === 'edit' ? 'Link sửa' : 'Link xem'}
      trailing={
        <Button type="button" variant="ghost" aria-label={`Xóa ${list.title} khỏi máy này`} onClick={onForget}>
          Xóa khỏi máy
        </Button>
      }
    />
  )
}

interface DialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const CREATE_FORM_ID = 'places-create-list'
const PASTE_FORM_ID = 'places-paste-link'

/**
 * Tạo danh sách rồi sang trang của chủ, nơi lời nhắc "Giữ link sửa này" hiện cho tới khi đã cất link.
 */
function CreateListDialog({ open, onOpenChange }: DialogProps) {
  const navigate = useNavigate()
  const createList = useCreateList()
  // Lần trước bấm Tạo mà mất mạng: điền sẵn tên đó và giữ token của nó, bấm Tạo gửi lại đúng lần cũ.
  const [pending] = useState(() => placesStore.getPendingCreate())
  const [attempts] = useState(() => new Map(pending ? [[pending.title, pending.token]] : []))
  const [title, setTitle] = useState(pending?.title ?? '')
  const [invalid, setInvalid] = useState<string | null>(null)
  const error = invalid ?? (createList.error ? getPlacesErrorMessage(createList.error) : null)

  function clearError() {
    setInvalid(null)
    if (createList.isError) createList.reset()
  }

  function close() {
    clearError()
    onOpenChange(false)
  }

  function submit(event: FormEvent) {
    event.preventDefault()
    if (createList.isPending) return
    const name = cleanText(title)
    if (name === '') return setInvalid('Nhập tên danh sách.')
    if (charLength(name) > PL_LIMITS.listTitle) {
      return setInvalid(`Tên danh sách tối đa ${PL_LIMITS.listTitle} ký tự.`)
    }
    setInvalid(null)
    createList.mutate(
      { title: name, attempts },
      { onSuccess: ({ list }) => void navigate(placesPaths.owner(list.id)) },
    )
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      dismissible={!createList.isPending}
      size="sm"
      title="Tạo danh sách"
      description="Bạn nhận một link sửa để giữ riêng và một link xem để gửi bạn bè."
      footer={
        <>
          <Button type="button" variant="outline" disabled={createList.isPending} onClick={close}>
            Hủy
          </Button>
          <Button type="submit" form={CREATE_FORM_ID} disabled={createList.isPending}>
            {createList.isPending && <Spinner />}
            {createList.isPending ? 'Đang tạo…' : 'Tạo danh sách'}
          </Button>
        </>
      }
    >
      <form id={CREATE_FORM_ID} onSubmit={submit} noValidate>
        <Field label="Tên danh sách" htmlFor="places-list-title" error={error}>
          <Input
            id="places-list-title"
            value={title}
            onChange={(event) => {
              setTitle(event.target.value)
              clearError()
            }}
            placeholder="Ví dụ: Quán ruột"
            autoFocus
            autoComplete="off"
            enterKeyHint="done"
            aria-invalid={error ? true : undefined}
          />
        </Field>
      </form>
    </ResponsiveDialog>
  )
}

/** Vì sao không đọc được thứ vừa dán. */
function unreadableLink(input: string): string {
  // Chép nhầm địa chỉ trang của chủ: không có khóa trong đó nên máy khác không mở được.
  if (input.includes(`${placesPaths.home()}/m/`)) {
    return 'Đây là địa chỉ trang của chủ, không có khóa trong đó. Hãy lấy link sửa hoặc link xem ở phần Chia sẻ.'
  }
  return 'Đây không phải link danh sách quán ăn. Hãy chép lại cả link rồi dán vào đây.'
}

/**
 * Dán link sửa hay link xem nhận từ nơi khác. App đã cài trên iPhone không dùng chung bộ nhớ với Safari nên đây là
 * cách đưa danh sách vào app.
 */
function PasteLinkDialog({ open, onOpenChange }: DialogProps) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [value, setValue] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [opening, setOpening] = useState(false)

  function change(text: string) {
    setValue(text)
    setError(null)
  }

  function close() {
    setError(null)
    onOpenChange(false)
  }

  async function paste() {
    try {
      const text = await navigator.clipboard.readText()
      if (text) change(text.trim())
    } catch {
      // Trình duyệt không cho đọc clipboard: người dùng tự dán vào ô.
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault()
    if (opening) return
    const link = parseShareLink(value)
    if (!link) return setError(unreadableLink(value))
    setError(null)
    setOpening(true)
    try {
      // Hỏi server trước khi chuyển trang: link sai thì báo ngay tại đây, link đúng thì trang mở ra có sẵn dữ liệu.
      const list = await queryClient.fetchQuery({ ...listQueryOptions(link.token), staleTime: 0 })
      // Link sửa thì vào thẳng trang của chủ. Đi qua /places/l/<token> là lịch sử và gợi ý địa chỉ của trình duyệt
      // giữ lại một link sửa dùng được, dù thanh địa chỉ được thay ngay sau đó.
      if (list.role === 'edit') {
        rememberOpenedList(queryClient, link.token, list)
        const { placeId } = link
        void navigate(placeId ? placesPaths.ownerPlace(list.id, placeId.toLowerCase()) : placesPaths.owner(list.id))
        return
      }
      // Trang link chia sẻ lo phần còn lại cho link xem.
      void navigate(
        link.placeId ? placesPaths.sharedPlace(link.token, link.placeId) : placesPaths.shared(link.token),
      )
    } catch (failure) {
      setError(getPlacesErrorMessage(failure))
    } finally {
      setOpening(false)
    }
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) close()
      }}
      dismissible={!opening}
      size="sm"
      title="Dán link"
      description="Link sửa hoặc link xem của một danh sách quán."
      footer={
        <>
          <Button type="button" variant="outline" disabled={opening} onClick={close}>
            Hủy
          </Button>
          <Button type="submit" form={PASTE_FORM_ID} disabled={opening || value.trim() === ''}>
            {opening && <Spinner />}
            Mở danh sách
          </Button>
        </>
      }
    >
      <form id={PASTE_FORM_ID} onSubmit={(event) => void submit(event)} noValidate>
        <div className="relative">
          <Input
            value={value}
            onChange={(event) => change(event.target.value)}
            aria-label="Link danh sách"
            placeholder="Dán link vào đây"
            autoFocus
            inputMode="url"
            enterKeyHint="go"
            autoCapitalize="off"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={error ? true : undefined}
            className="pr-11"
          />
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Dán từ clipboard"
            onClick={() => void paste()}
            className="absolute top-0 right-0 text-muted-foreground"
          >
            <ClipboardPasteIcon />
          </Button>
        </div>
        {error && (
          <p role="alert" className="mt-2 flex items-start gap-1.5 text-small text-destructive">
            <AlertCircleIcon className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            <span className="min-w-0">{error}</span>
          </p>
        )}
      </form>
    </ResponsiveDialog>
  )
}
