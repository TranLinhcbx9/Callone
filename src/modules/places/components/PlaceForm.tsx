import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react'
import { ClipboardPasteIcon, PlusIcon, Trash2Icon } from 'lucide-react'
import { ChoiceChip } from '@/modules/places/components/ChoiceChip'
import { CityPicker } from '@/modules/places/components/CityPicker'
import { LocationField } from '@/modules/places/components/LocationField'
import { StarRating } from '@/modules/places/components/StarRating'
import { STATUS_OPTIONS } from '@/modules/places/components/labels'
import type { LocationState } from '@/modules/places/components/location'
import { MEAL_TIMES, PLACE_LIMITS, PRICE_BANDS, type DraftErrors, type PlaceDraft } from '@/modules/places/domain/form'
import { cityOptions, similarPlaces, tagOptions } from '@/modules/places/domain/list'
import { extractMapsUrl } from '@/modules/places/domain/mapsUrl'
import { caseKey, cleanText } from '@/modules/places/domain/text'
import type { Place, PlaceStatus } from '@/modules/places/domain/types'
import { todayIsoDate } from '@/shared/lib/date'
import { AppLink } from '@/shared/ui/AppLink'
import { ChipInput } from '@/shared/ui/ChipInput'
import { Field } from '@/shared/ui/Field'
import { Notice } from '@/shared/ui/Notice'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'
import { Spinner } from '@/shared/ui/Spinner'
import { BottomBar } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { Label } from '@/shared/ui/label'
import { Textarea } from '@/shared/ui/textarea'

const TAGS_ID = 'place-tags'

/** Gợi ý nhãn khi danh sách chưa có nhãn nào: chạm một cái nhanh hơn gõ một tay. */
const DEFAULT_TAGS = ['bún phở', 'cà phê', 'nhậu', 'hải sản', 'ăn vặt', 'chè']
const MAX_TAG_SUGGESTIONS = 6
const MAX_SIMILAR = 3
const NO_PLACES: readonly Place[] = []
const IDLE: LocationState = { status: 'idle' }

/** Safari và Firefox trên máy tính không có bộ chọn tháng: ô thành ô chữ, cần nhắc cách gõ. */
function hasMonthPicker(): boolean {
  const input = document.createElement('input')
  input.setAttribute('type', 'month')
  return input.type === 'month'
}

/** Enter chỉ thu bàn phím, không gửi form: lưu bằng nút ở chân màn hình. */
function blurOnEnter(event: KeyboardEvent<HTMLInputElement>) {
  if (event.key !== 'Enter') return
  event.preventDefault()
  event.currentTarget.blur()
}

function mapsHint(text: string): ReactNode {
  const typed = text.trim()
  if (typed === '') return 'Trong app Google Maps bấm Chia sẻ rồi sao chép. Dán cả đoạn cũng được.'
  const url = extractMapsUrl(typed)
  if (url === null) return 'Chưa thấy link mở địa điểm Google Maps trong đoạn này.'
  // Đoạn dán có cả tên và địa chỉ: cho thấy đúng thứ sẽ được lưu.
  return url === typed ? 'Link Google Maps hợp lệ.' : <span className="break-all">Sẽ lưu link {url}</span>
}

function tagSuggestions(known: readonly string[], chosen: readonly string[]): string[] {
  const seen = new Set(chosen.map(caseKey))
  return [...known, ...DEFAULT_TAGS]
    .filter((tag) => {
      const key = caseKey(tag)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })
    .slice(0, MAX_TAG_SUGGESTIONS)
}

/** Đánh dấu ô đang lỗi để cuộn tới ô đầu tiên sau khi bấm Lưu. */
function FormRow({ invalid, children }: { invalid: boolean; children: ReactNode }) {
  return <div data-invalid={invalid ? '' : undefined}>{children}</div>
}

export interface PlaceFormProps {
  /** Trạng thái form, giữ nguyên chữ người dùng gõ. Trang lưu nó lại trên máy để không mất khi chuyển app. */
  draft: PlaceDraft
  onChange: (patch: Partial<PlaceDraft>) => void
  /** Nhận bản nháp cuối cùng, đã gộp cả nhãn đang gõ dở. Dùng bản này để parseDraft. */
  onSubmit: (draft: PlaceDraft) => void
  errors?: DraftErrors
  /** Lỗi khi lưu (mất mạng, hai máy cùng sửa). Chữ đã gõ vẫn giữ nguyên. */
  submitError?: string | null
  isSaving?: boolean
  /** Chỉ truyền khi sửa quán có sẵn (không phải id sinh sẵn cho quán mới). */
  editingPlaceId?: string
  /** Gọi sau khi người dùng đã xác nhận xóa. */
  onDelete?: () => void
  isDeleting?: boolean
  /** Mọi quán của danh sách: gợi ý quán trùng tên, thành phố và nhãn đã dùng. */
  places?: readonly Place[]
  getPlaceHref?: (place: Place) => string
  /** YYYY-MM theo giờ Việt Nam, điền sẵn khi chuyển sang Đã ăn. Mặc định lấy từ đồng hồ. */
  currentMonth?: string
  location?: LocationState
  /** Gọi navigator.geolocation. Không truyền thì không có nút "Mình đang ở đây". */
  onLocate?: () => void
  /** Đưa location về idle (sau khi dùng hoặc bỏ kết quả). */
  onLocationReset?: () => void
}

/**
 * Form thêm và sửa quán. Chỉ bắt buộc tên và thành phố, nên hai ô đó và các lựa chọn một chạm đứng trên cùng.
 * Nút Lưu nằm trong BottomBar, trang bọc bằng <PageBody padBottom>.
 */
export function PlaceForm({
  draft,
  onChange,
  onSubmit,
  errors,
  submitError,
  isSaving,
  editingPlaceId,
  onDelete,
  isDeleting,
  places = NO_PLACES,
  getPlaceHref,
  currentMonth = todayIsoDate().slice(0, 7),
  location = IDLE,
  onLocate,
  onLocationReset,
}: PlaceFormProps) {
  const editing = editingPlaceId !== undefined
  const formRef = useRef<HTMLFormElement>(null)
  const focusError = useRef(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [monthPicker] = useState(hasMonthPicker)
  const [initialName] = useState(draft.name)

  // Sửa mà chưa đụng tới tên thì đừng nhắc những quán tên gần giống nó.
  const similar =
    editing && cleanText(draft.name) === cleanText(initialName)
      ? []
      : similarPlaces(
          places.filter((place) => place.id !== editingPlaceId),
          draft.name,
        ).slice(0, MAX_SIMILAR)
  const suggestedTags = tagSuggestions(tagOptions(places), draft.tags)
  const tagsFull = draft.tags.length >= PLACE_LIMITS.tags
  // Gõ quá thì giữ đủ chữ và báo ngay, không lặng lẽ cắt bớt: người dùng tự chọn nhãn nào bỏ.
  const tagsError =
    errors?.tags ?? (draft.tags.length > PLACE_LIMITS.tags ? `Tối đa ${PLACE_LIMITS.tags} nhãn.` : undefined)
  const busy = Boolean(isSaving || isDeleting)

  useEffect(() => {
    if (!focusError.current || !errors || Object.keys(errors).length === 0) return
    focusError.current = false
    const row = formRef.current?.querySelector('[data-invalid]')
    row?.scrollIntoView({ block: 'center' })
    // Ô nhập trước, nút sau: ở hàng nhãn, nút xóa của chip đứng trước ô nhập và bấm Enter nhầm là mất nhãn.
    // input[aria-hidden] là ô ngầm của Radix, không focus được.
    const target =
      row?.querySelector<HTMLElement>('input:not([aria-hidden]), textarea') ?? row?.querySelector<HTMLElement>('button')
    target?.focus({ preventScroll: true })
  }, [errors])

  function submit(event: FormEvent) {
    event.preventDefault()
    // Safari trên iPhone không làm ô nhập mất focus khi bấm nút, nên nhãn đang gõ dở chưa được thêm vào danh sách.
    const field = document.getElementById(TAGS_ID)
    const chosen = new Set(draft.tags.map(caseKey))
    const pending =
      field instanceof HTMLInputElement
        ? field.value
            .split(',')
            .map(cleanText)
            .filter((tag) => tag !== '' && !chosen.has(caseKey(tag)))
        : []
    const final = pending.length === 0 ? draft : { ...draft, tags: [...draft.tags, ...pending] }
    if (final !== draft) onChange({ tags: final.tags })
    focusError.current = true
    onSubmit(final)
  }

  function changeStatus(status: PlaceStatus) {
    onChange(status === 'eaten' && draft.visitedMonth === '' ? { status, visitedMonth: currentMonth } : { status })
  }

  async function pasteMapsText() {
    try {
      const text = (await navigator.clipboard.readText()).trim()
      if (text) onChange({ mapsText: text })
    } catch {
      // Trình duyệt không cho đọc clipboard: người dùng tự dán vào ô.
    }
  }

  return (
    <form ref={formRef} onSubmit={submit} noValidate className="flex flex-col gap-6">
      <FormRow invalid={Boolean(errors?.name)}>
        <Field label="Tên quán" htmlFor="place-name" error={errors?.name}>
          <Input
            id="place-name"
            value={draft.name}
            onChange={(event) => onChange({ name: event.target.value })}
            placeholder="Ví dụ: Bún bò cô Ba"
            maxLength={PLACE_LIMITS.name}
            autoComplete="off"
            autoFocus={!editing && draft.name === ''}
            enterKeyHint="done"
            onKeyDown={blurOnEnter}
            aria-invalid={errors?.name ? true : undefined}
          />
          {similar.length > 0 && (
            <Notice tone="info">
              <p>Đã có quán tên gần giống:</p>
              <ul className="mt-1 flex flex-col gap-1">
                {similar.map((place) => (
                  <li key={place.id} className="[overflow-wrap:anywhere]">
                    {getPlaceHref ? (
                      <AppLink href={getPlaceHref(place)} className="font-medium underline underline-offset-2">
                        {place.name}
                      </AppLink>
                    ) : (
                      <span className="font-medium">{place.name}</span>
                    )}{' '}
                    · {place.city}
                  </li>
                ))}
              </ul>
            </Notice>
          )}
        </Field>
      </FormRow>

      <FormRow invalid={Boolean(errors?.city)}>
        <Field label="Thành phố" htmlFor="place-city" error={errors?.city}>
          <CityPicker
            id="place-city"
            value={draft.city}
            onChange={(city) => onChange({ city })}
            knownCities={cityOptions(places)}
            invalid={Boolean(errors?.city)}
          />
        </Field>
      </FormRow>

      <Field label="Đã ăn hay muốn thử?">
        <SegmentedControl<PlaceStatus>
          ariaLabel="Đã ăn hay muốn thử"
          value={draft.status}
          onValueChange={changeStatus}
          options={STATUS_OPTIONS}
        />
      </Field>

      <p className="border-t border-border pt-5 text-small text-muted-foreground">
        Phần dưới không bắt buộc, thêm lúc nào cũng được.
      </p>

      <FormRow invalid={Boolean(errors?.rating)}>
        <Field label="Điểm của bạn" error={errors?.rating}>
          <StarRating value={draft.rating} onChange={(rating) => onChange({ rating })} label="Điểm của bạn" />
        </Field>
      </FormRow>

      <FormRow invalid={Boolean(errors?.dish)}>
        <Field label="Món nên gọi" htmlFor="place-dish" error={errors?.dish}>
          <Input
            id="place-dish"
            value={draft.dish}
            onChange={(event) => onChange({ dish: event.target.value })}
            placeholder="Ví dụ: bún bò gân"
            maxLength={PLACE_LIMITS.dish}
            autoComplete="off"
            enterKeyHint="done"
            onKeyDown={blurOnEnter}
            aria-invalid={errors?.dish ? true : undefined}
          />
        </Field>
      </FormRow>

      <Field label="Mức giá một người">
        <div role="group" aria-label="Mức giá một người" className="flex flex-wrap gap-2">
          {PRICE_BANDS.map((band) => (
            <ChoiceChip
              key={band.value}
              selected={draft.priceBand === band.value}
              className="tnum"
              onClick={() => onChange({ priceBand: draft.priceBand === band.value ? null : band.value })}
            >
              {band.label}
            </ChoiceChip>
          ))}
        </div>
      </Field>

      <Field label="Buổi">
        {/* Năm cột bằng nhau ở điện thoại để cả năm buổi nằm trọn một hàng ở màn 360px. */}
        <div role="group" aria-label="Buổi" className="grid grid-cols-5 gap-1.5 sm:flex sm:flex-wrap sm:gap-2">
          {MEAL_TIMES.map((meal) => {
            const selected = draft.mealTimes.includes(meal.value)
            return (
              <ChoiceChip
                key={meal.value}
                selected={selected}
                className="px-0 sm:px-3.5"
                onClick={() =>
                  onChange({
                    mealTimes: selected
                      ? draft.mealTimes.filter((value) => value !== meal.value)
                      : [...draft.mealTimes, meal.value],
                  })
                }
              >
                {meal.label}
              </ChoiceChip>
            )
          })}
        </div>
      </Field>

      <FormRow invalid={Boolean(tagsError)}>
        <Field
          label="Nhãn"
          htmlFor={TAGS_ID}
          error={tagsError}
          hint={tagsFull ? `Đã đủ ${PLACE_LIMITS.tags} nhãn.` : undefined}
        >
          <ChipInput
            id={TAGS_ID}
            values={draft.tags}
            // Không dùng maxItems: câu báo đầy của ChipInput nói về số người.
            onValuesChange={(tags) => onChange({ tags })}
            maxLength={PLACE_LIMITS.tag}
            placeholder="Thêm nhãn"
            invalid={Boolean(tagsError)}
          />
          {!tagsFull && suggestedTags.length > 0 && (
            <div role="group" aria-label="Gợi ý nhãn" className="flex flex-wrap gap-2">
              {suggestedTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  // Giữ focus ở ô nhãn, để chữ đang gõ dở không tự thành một nhãn.
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onChange({ tags: [...draft.tags, tag] })}
                  className="inline-flex h-10 max-w-full items-center gap-1 rounded-full border border-dashed border-input px-3 text-small text-muted-foreground transition-colors outline-none hover:bg-accent hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/30"
                >
                  <PlusIcon className="size-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{tag}</span>
                </button>
              ))}
            </div>
          )}
        </Field>
      </FormRow>

      <FormRow invalid={Boolean(errors?.address)}>
        <Field
          label="Địa chỉ"
          htmlFor="place-address"
          error={errors?.address}
          hint="Có địa chỉ mới bật được thẻ Google Maps."
        >
          <Input
            id="place-address"
            value={draft.address}
            onChange={(event) => onChange({ address: event.target.value })}
            placeholder="Ví dụ: 1 Lê Lợi"
            maxLength={PLACE_LIMITS.address}
            autoComplete="off"
            enterKeyHint="done"
            onKeyDown={blurOnEnter}
            aria-invalid={errors?.address ? true : undefined}
          />
        </Field>
      </FormRow>

      <FormRow invalid={Boolean(errors?.mapsText)}>
        <Field label="Link Google Maps" htmlFor="place-maps" error={errors?.mapsText} hint={mapsHint(draft.mapsText)}>
          <div className="relative">
            {/* textarea chứ không phải input: input xóa dấu xuống dòng nên link dính vào chữ đứng sau. */}
            <Textarea
              id="place-maps"
              rows={1}
              value={draft.mapsText}
              onChange={(event) => onChange({ mapsText: event.target.value })}
              placeholder="Dán link quán"
              inputMode="url"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={errors?.mapsText ? true : undefined}
              className="max-h-32 min-h-10 py-2 pr-11 break-all"
            />
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label="Dán từ clipboard"
              onClick={pasteMapsText}
              className="absolute top-0 right-0 text-muted-foreground"
            >
              <ClipboardPasteIcon />
            </Button>
          </div>
        </Field>
      </FormRow>

      {(onLocate || draft.lat !== null) && (
        <FormRow invalid={Boolean(errors?.lat)}>
          <Field label="Vị trí" error={errors?.lat}>
            <LocationField
              lat={draft.lat}
              lng={draft.lng}
              location={location}
              onLocate={onLocate}
              onReset={() => onLocationReset?.()}
              onUse={(lat, lng) => {
                onChange({ lat, lng })
                onLocationReset?.()
              }}
              onClear={() => onChange({ lat: null, lng: null })}
            />
          </Field>
        </FormRow>
      )}

      {draft.status === 'eaten' && (
        <FormRow invalid={Boolean(errors?.visitedMonth)}>
          <Field
            label="Tháng ăn gần nhất"
            htmlFor="place-month"
            error={errors?.visitedMonth}
            hint={monthPicker ? undefined : `Gõ năm rồi tháng, ví dụ ${currentMonth}.`}
          >
            <Input
              id="place-month"
              type="month"
              min="2000-01"
              max="2100-12"
              value={draft.visitedMonth}
              onChange={(event) => onChange({ visitedMonth: event.target.value })}
              onKeyDown={blurOnEnter}
              aria-invalid={errors?.visitedMonth ? true : undefined}
              className="min-h-10 appearance-none"
            />
          </Field>
        </FormRow>
      )}

      <FormRow invalid={Boolean(errors?.note)}>
        <Field label="Ghi chú" htmlFor="place-note" error={errors?.note} hint="Người xem link sẽ thấy.">
          <Textarea
            id="place-note"
            rows={3}
            value={draft.note}
            onChange={(event) => onChange({ note: event.target.value })}
            placeholder="Ví dụ: đi sớm, trưa là hết"
            maxLength={PLACE_LIMITS.note}
            aria-invalid={errors?.note ? true : undefined}
          />
        </Field>
      </FormRow>

      <div className="flex items-start gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
        <Checkbox
          id="place-hidden"
          checked={draft.hidden}
          onCheckedChange={(checked) => onChange({ hidden: checked === true })}
          aria-describedby="place-hidden-hint"
        />
        <div className="min-w-0">
          <Label htmlFor="place-hidden">Ẩn khỏi link xem</Label>
          <p id="place-hidden-hint" className="mt-0.5 text-small text-muted-foreground">
            {draft.status === 'want' ? 'Quán muốn thử vốn không hiện ở link xem.' : 'Chỉ bạn thấy quán này.'}
          </p>
        </div>
      </div>

      <BottomBar>
        <div className="flex w-full flex-col gap-2">
          {submitError && <Notice tone="danger">{submitError}</Notice>}
          <div className="flex items-center gap-2">
            {onDelete && (
              <Button
                type="button"
                variant="destructive"
                size="icon-lg"
                aria-label="Xóa quán"
                disabled={busy}
                onClick={() => setConfirmingDelete(true)}
              >
                {isDeleting ? <Spinner /> : <Trash2Icon />}
              </Button>
            )}
            <Button type="submit" size="lg" disabled={busy} className="flex-1">
              {isSaving && <Spinner />}
              {isSaving ? 'Đang lưu…' : editing ? 'Lưu thay đổi' : 'Lưu quán'}
            </Button>
          </div>
        </div>
      </BottomBar>

      {onDelete && (
        <ResponsiveDialog
          open={confirmingDelete}
          onOpenChange={setConfirmingDelete}
          size="sm"
          title="Xóa quán này?"
          description={
            <>
              <span className="font-semibold [overflow-wrap:anywhere] text-foreground">{draft.name || 'Quán này'}</span>{' '}
              sẽ bị xóa khỏi danh sách, không lấy lại được.
            </>
          }
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setConfirmingDelete(false)}>
                Hủy
              </Button>
              <Button
                type="button"
                variant="danger"
                onClick={() => {
                  setConfirmingDelete(false)
                  onDelete()
                }}
              >
                Xóa quán
              </Button>
            </>
          }
        />
      )}
    </form>
  )
}
