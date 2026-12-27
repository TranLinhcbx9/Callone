/** Nối PlaceForm với bản nháp trên máy, các mutation và vị trí của điện thoại. Luật nằm ở formState.ts. */
import { useEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { getInvalidDetail, getPlacesErrorMessage } from '@/modules/places/api/errors'
import { PlaceForm } from '@/modules/places/components/PlaceForm'
import type { DraftErrors, PlaceDraft } from '@/modules/places/domain/form'
import type { PlaceInput, PlaceList } from '@/modules/places/domain/types'
import { listQueryOptions } from '@/modules/places/hooks/useList'
import { useLastCity, usePlaceDraft, useRememberList } from '@/modules/places/hooks/useLocalState'
import { useDeletePlace, useSavePlace } from '@/modules/places/hooks/useMutations'
import { FormNoticeBar } from '@/modules/places/pages/form/FormNoticeBar'
import { FormSkeleton, PlaceNotFound } from '@/modules/places/pages/form/FormStates'
import {
  isSameDraft,
  isSameInput,
  openDeletedForm,
  openEditForm,
  openNewForm,
  parseForList,
  resolveConflict,
  resolveDeleted,
  type FormState,
  type NewFormState,
} from '@/modules/places/pages/form/formState'
import { useLocationRequest } from '@/modules/places/pages/form/useLocationRequest'
import { showInList } from '@/modules/places/pages/owner/useListFilter'
import { placesPaths } from '@/modules/places/paths'
import { NEW_PLACE_KEY, placesStore, type PlaceDraftEntry } from '@/modules/places/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { todayIsoDate } from '@/shared/lib/date'
import type { AppError } from '@/shared/lib/errors'
import { historyTrail } from '@/shared/lib/historyTrail'
import { newId } from '@/shared/lib/id'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

/** Ô của form có chỗ hiện lỗi, theo tên khóa trong p_data. Lỗi của khóa khác hiện cạnh nút Lưu. */
const ERROR_FIELDS: Readonly<Record<string, keyof PlaceDraft>> = {
  name: 'name',
  city: 'city',
  rating: 'rating',
  dish: 'dish',
  tags: 'tags',
  address: 'address',
  maps_url: 'mapsText',
  lat: 'lat',
  lng: 'lat',
  visited_month: 'visitedMonth',
  note: 'note',
}

/** resolving: đang tải bản mới nhất sau xung đột. saved, deleted: xong việc, đang rời trang. */
type Phase = 'editing' | 'resolving' | 'saved' | 'deleted'

export interface PlaceFormScreenProps {
  token: string
  listId: string
  list: PlaceList
  /** Quán đang sửa theo đường dẫn; không có là form thêm. */
  placeId?: string
  /** Đang hỏi lại server: bản đang có có thể chưa mới nhất. */
  refreshing: boolean
}

export function PlaceFormScreen({ token, listId, list, placeId, refreshing }: PlaceFormScreenProps) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const savePlace = useSavePlace()
  const deletePlace = useDeletePlace()
  const stored = usePlaceDraft(listId, placeId ?? NEW_PLACE_KEY)
  const lastCity = useLastCity()
  const { location, locate, reset: resetLocation } = useLocationRequest()
  useRememberList(token, list)

  const [month] = useState(() => todayIsoDate().slice(0, 7))
  const place = list.places.find((item) => item.id === placeId)
  const newForm = (entry: PlaceDraftEntry | null) =>
    openNewForm({ stored: entry, places: list.places, city: lastCity ?? '', month, newId })

  // Chốt một lần lúc mở: cache đổi về sau (vừa lưu, vừa xóa, máy khác sửa) không được đổi chữ đang nằm trong form.
  const [initial] = useState<NewFormState | null>(() => {
    if (placeId === undefined) return newForm(stored.entry)
    return place ? openEditForm(stored.entry, place) : null
  })
  const [form, setForm] = useState<FormState | null>(initial)
  // Chọn sẵn id cho form của quán đã bị xóa, để lúc render không tự sinh.
  const [spareId] = useState(newId)
  // Đường dẫn sửa mở lúc cache còn cũ: quán tải về sau thì dựng form lúc đó.
  if (!form && place) setForm(openEditForm(stored.entry, place))
  // Không còn quán mà máy còn chữ đang sửa thì vẫn mở form. Chờ hỏi server xong mới kết luận là không còn.
  else if (!form && placeId !== undefined && !refreshing && stored.entry) {
    setForm(openDeletedForm(stored.entry, () => spareId, list.places))
  }

  const [phase, setPhase] = useState<Phase>('editing')
  /** Lớn hơn 0 sau lần bấm Lưu còn lỗi: từ đó lỗi cập nhật theo chữ đang sửa. */
  const [attempt, setAttempt] = useState(0)
  const [serverErrors, setServerErrors] = useState<DraftErrors>()
  const [submitError, setSubmitError] = useState<string | null>(null)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
    }
  }, [])

  // Giữ nháp trên máy theo từng lần gõ, để chuyển qua Google Maps chép link rồi quay lại không mất.
  const { save: storeDraft, clear: clearDraft } = stored
  useEffect(() => {
    if (!form || phase === 'saved' || phase === 'deleted') return
    if (form.baseline && isSameDraft(form.entry.draft, form.baseline)) clearDraft()
    else storeDraft(form.entry)
  }, [form, phase, storeDraft, clearDraft])

  useEffect(() => {
    const handOff = initial?.handOff
    // Form sửa của quán đó đã có nháp thì giữ nháp ấy: nó mới hơn.
    if (handOff && !placesStore.getDraft(listId, handOff.placeId)) {
      placesStore.setDraft(listId, handOff.placeId, handOff)
    }
  }, [initial, listId])

  const listHref = placesPaths.owner(listId)
  const backHref = placeId !== undefined && place ? placesPaths.ownerPlace(listId, placeId) : listHref
  const goBack = useGoBack(backHref)
  const goToList = useGoBack(listHref)

  const adding = form !== null && form.entry.baseVersion === null
  const title = adding ? 'Thêm quán' : 'Sửa quán'
  useDocumentTitle(`${title} · ${list.title}`)

  if (!form) {
    return (
      <>
        <PageHeader title={title} subtitle={list.title} backHref={listHref} backIcon="close" />
        <PageBody>{refreshing ? <FormSkeleton /> : <PlaceNotFound listHref={listHref} />}</PageBody>
      </>
    )
  }

  const checked = attempt > 0 ? parseForList(form.entry.draft, list.places, form.entry.placeId) : null
  const errors = checked && !checked.ok ? checked.errors : serverErrors

  function change(patch: Partial<PlaceDraft>) {
    setSubmitError(null)
    setServerErrors(undefined)
    setForm(
      (current) =>
        current && { ...current, entry: { ...current.entry, draft: { ...current.entry.draft, ...patch } } },
    )
  }

  function finish(savedId: string, latest: PlaceList) {
    setPhase('saved')
    clearDraft()
    toast.success('Đã lưu quán')
    // Sửa xong thì về trang quán.
    if (savedId === placeId) return goBack()
    // Quán mới (kể cả quán thêm lại) thì về danh sách, ở đúng tab của nó để thấy nó trên cùng.
    const saved = latest.places.find((item) => item.id === savedId)
    if (saved) showInList(listId, saved)
    leaveToList()
  }

  function showResolved(next: (current: FormState) => FormState, sent: FormState) {
    setForm((current) => next(current ?? sent))
    setPhase('editing')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function showError(error: AppError) {
    const invalid = getInvalidDetail(error)
    const field = invalid && Object.hasOwn(ERROR_FIELDS, invalid.field) ? ERROR_FIELDS[invalid.field] : undefined
    if (field) setServerErrors({ [field]: getPlacesErrorMessage(error) })
    else setSubmitError(getPlacesErrorMessage(error))
  }

  async function handleSaveError(error: AppError, sent: FormState, input: PlaceInput) {
    // Chọn sẵn id cho trường hợp phải thành quán mới, để hàm cập nhật state không tự sinh.
    const spareId = newId()
    const spare = () => spareId
    if (error.code === 'PL_NOT_FOUND') {
      showResolved((current) => resolveDeleted(current, spare), sent)
      return
    }
    if (error.code !== 'PL_CONFLICT') {
      showError(error)
      return
    }

    setPhase('resolving')
    let latest: PlaceList
    try {
      latest = await queryClient.fetchQuery({ ...listQueryOptions(token), staleTime: 0 })
    } catch (loadError) {
      if (!alive.current) return
      setPhase('editing')
      setSubmitError(getPlacesErrorMessage(loadError))
      return
    }
    if (!alive.current) return

    const saved = latest.places.find((item) => item.id === sent.entry.placeId)
    if (!saved) showResolved((current) => resolveDeleted(current, spare), sent)
    // Server đã có đúng thứ vừa gửi: coi như lưu xong.
    else if (isSameInput(input, saved)) finish(saved.id, latest)
    else showResolved((current) => resolveConflict(current, saved, spare), sent)
  }

  function submit(draft: PlaceDraft) {
    if (!form || savePlace.isPending || phase !== 'editing') return
    setSubmitError(null)
    setServerErrors(undefined)
    const result = parseForList(draft, list.places, form.entry.placeId)
    if (!result.ok) {
      setAttempt((count) => count + 1)
      return
    }
    setAttempt(0)
    const sent: FormState = { ...form, entry: { ...form.entry, draft }, notice: null }
    setForm(sent)
    // Id phải nằm trên máy trước khi gọi (hợp đồng mục 10): mất phản hồi rồi mở lại app vẫn gửi đúng id đó.
    storeDraft(sent.entry)
    savePlace.mutate(
      { token, placeId: sent.entry.placeId, input: result.input, expectedVersion: sent.entry.baseVersion },
      {
        onSuccess: (updated) => finish(sent.entry.placeId, updated),
        onError: (error) => void handleSaveError(error, sent, result.input),
      },
    )
  }

  /**
   * Rời form về danh sách. Với form sửa, chỉ tới đây khi quán của đường dẫn không còn (vừa xóa, hoặc bị xóa ở máy khác
   * rồi được thêm lại thành quán mới): trang của nó không được nằm lại, kẻo Back ra "Không tìm thấy quán".
   */
  function leaveToList() {
    if (placeId === undefined || !historyTrail.previousIs(placesPaths.ownerPlace(listId, placeId))) {
      goToList()
    } else if (historyTrail.previousIs(listHref, 2)) {
      // Đi từ danh sách vào trang quán rồi mới sửa: lùi hai bước là về đúng danh sách.
      void navigate(-2)
    } else {
      // Trang quán được mở thẳng: lùi về nó rồi thay bằng danh sách.
      window.addEventListener('popstate', () => void navigate(listHref, { replace: true }), { once: true })
      void navigate(-1)
    }
  }

  function remove() {
    if (!form) return
    deletePlace.mutate(
      // Theo id trong form, không theo đường dẫn: quán bị xóa rồi thêm lại thì form đang sửa quán mới.
      { token, placeId: form.entry.placeId },
      {
        onSuccess: () => {
          setPhase('deleted')
          toast.success('Đã xóa quán')
          leaveToList()
        },
        onError: (error) => toast.error(getPlacesErrorMessage(error)),
      },
    )
  }

  function discard() {
    if (!form) return
    const saved = list.places.find((item) => item.id === form.entry.placeId)
    clearDraft()
    resetLocation()
    setAttempt(0)
    setServerErrors(undefined)
    setSubmitError(null)
    setForm(saved ? openEditForm(null, saved) : newForm(null))
  }

  return (
    <>
      <PageHeader title={title} subtitle={list.title} backHref={backHref} backIcon="close" />
      <PageBody padBottom>
        {form.notice && (
          <FormNoticeBar notice={form.notice} adding={adding} listId={listId} onDiscard={discard} />
        )}
        <PlaceForm
          draft={form.entry.draft}
          onChange={change}
          onSubmit={submit}
          errors={errors}
          submitError={submitError}
          isSaving={savePlace.isPending || phase === 'resolving' || phase === 'saved'}
          editingPlaceId={adding ? undefined : form.entry.placeId}
          onDelete={placeId !== undefined && !adding ? remove : undefined}
          isDeleting={deletePlace.isPending || phase === 'deleted'}
          places={list.places}
          getPlaceHref={(item) => placesPaths.ownerPlace(listId, item.id)}
          currentMonth={month}
          location={location}
          onLocate={locate}
          onLocationReset={resetLocation}
        />
      </PageBody>
    </>
  )
}
