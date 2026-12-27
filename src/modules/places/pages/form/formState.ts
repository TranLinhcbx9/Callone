/**
 * Bản nháp nào được đưa vào form thêm và sửa quán, và làm gì khi lần lưu đụng dữ liệu đã đổi trên server.
 * Thuần (không React, không I/O) để test được. Ba điều phải giữ: không mất chữ người dùng gõ, không tạo quán trùng,
 * không âm thầm đè lên bản máy khác vừa sửa.
 */
import { canonicalCity, cityKey } from '@/modules/places/domain/city'
import { draftFromPlace, emptyDraft, parseDraft, type PlaceDraft } from '@/modules/places/domain/form'
import { cityOptions } from '@/modules/places/domain/list'
import type { Place, PlaceInput } from '@/modules/places/domain/types'
import type { PlaceDraftEntry } from '@/modules/places/storage'
import { normalizeSearch } from '@/shared/lib/text'

/** Điều cần nói với người dùng về nội dung đang nằm trong form. */
export type FormNotice =
  /** Đưa lại chữ gõ dở. */
  | { kind: 'restored' }
  /** Đưa lại chữ sửa dở, nhưng quán đã được sửa ở nơi khác từ lúc đó. */
  | { kind: 'stale' }
  /** Lưu bị xung đột, đã gộp bản mới nhất với phần mình sửa. */
  | { kind: 'merged' }
  /** Lưu bị xung đột mà không còn biết mình đã sửa ô nào: lưu lần nữa là đè. */
  | { kind: 'conflict' }
  /** Đang thêm thì biết lần bấm trước đã lưu được quán này. */
  | { kind: 'alreadySaved' }
  /** Lần bấm trước đã lưu quán `name`, chữ đang gõ là của một quán khác. */
  | { kind: 'splitOff'; name: string }
  /** Phần gõ thêm sau lần lưu mất phản hồi đã chuyển sang form sửa của quán `placeId`. */
  | { kind: 'moved'; name: string; placeId: string }
  /** Quán đang sửa không còn trên server. */
  | { kind: 'deleted' }

export interface FormState {
  /** Đúng thứ được giữ làm bản nháp trên máy: chữ trong form, id quán và phiên bản đang sửa. */
  entry: PlaceDraftEntry
  /** Nội dung trước khi người dùng gõ, để biết có gì đáng giữ và để gộp khi xung đột. null: không còn biết. */
  baseline: PlaceDraft | null
  notice: FormNotice | null
}

export interface NewFormState extends FormState {
  /** Bản nháp cần chuyển sang form sửa của quán đã lưu (khóa nháp là id quán). */
  handOff?: PlaceDraftEntry
}

/** parseDraft với thành phố viết theo cách danh sách đang dùng. */
export function parseForList(draft: PlaceDraft, places: readonly Place[], placeId: string) {
  // Không tính chính quán đang sửa, để còn sửa được cách viết của một thành phố chỉ mình nó dùng.
  const known = cityOptions(places.filter((place) => place.id !== placeId))
  return parseDraft({ ...draft, city: canonicalCity(draft.city, known) })
}

const sameValue = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

export function isSameDraft(a: PlaceDraft, b: PlaceDraft): boolean {
  return (Object.keys(a) as (keyof PlaceDraft)[]).every((key) => sameValue(a[key], b[key]))
}

/** Dạng so sánh của một quán. Thành phố so theo khóa, vì lúc lưu nó được viết lại theo danh sách. */
function contentKey(input: PlaceInput): string {
  return JSON.stringify([
    input.name,
    cityKey(input.city),
    input.status,
    input.rating,
    input.dish,
    input.priceBand,
    input.mealTimes,
    input.tags,
    input.address,
    input.mapsUrl,
    input.lat,
    input.lng,
    input.visitedMonth,
    input.note,
    input.hidden,
  ])
}

export const isSameInput = (a: PlaceInput, b: PlaceInput): boolean => contentKey(a) === contentKey(b)

/** Bản nháp ghi ra đúng quán đã lưu thì không còn gì phải giữ. */
function isSameContent(draft: PlaceDraft, place: Place): boolean {
  const parsed = parseDraft(draft)
  return parsed.ok && isSameInput(parsed.input, place)
}

/** Cùng một quán theo tên, bỏ qua dấu, hoa thường và khoảng trắng: sửa lỗi bỏ dấu không thành quán khác. */
const isSameName = (a: string, b: string) => normalizeSearch(a) === normalizeSearch(b)

/**
 * Gộp ba phía khi hai máy cùng sửa: ô mình không đụng thì lấy bản mới nhất (kể cả cờ ẩn, để một form cũ không mở lại
 * quán vừa được ẩn), ô mình đã sửa thì giữ của mình.
 */
export function mergeDraft(base: PlaceDraft, mine: PlaceDraft, theirs: PlaceDraft): PlaceDraft {
  const merged: PlaceDraft = { ...theirs }
  for (const key of Object.keys(mine) as (keyof PlaceDraft)[]) {
    if (!sameValue(mine[key], base[key])) Object.assign(merged, { [key]: mine[key] })
  }
  // Tọa độ là một cặp: không ghép vĩ độ của máy này với kinh độ của máy kia.
  if (mine.lat !== base.lat || mine.lng !== base.lng) Object.assign(merged, { lat: mine.lat, lng: mine.lng })
  return merged
}

export interface NewFormOptions {
  /** Bản nháp của form thêm đang lưu trên máy. */
  stored: PlaceDraftEntry | null
  places: readonly Place[]
  /** Thành phố điền sẵn: lần trước đã chọn. */
  city: string
  /** YYYY-MM theo giờ Việt Nam. */
  month: string
  newId: () => string
}

export function openNewForm({ stored, places, city, month, newId }: NewFormOptions): NewFormState {
  const empty = emptyDraft(city, month)
  const open = (entry: PlaceDraftEntry, notice: FormNotice | null): NewFormState => ({ entry, baseline: empty, notice })
  const asNew = (draft: PlaceDraft): PlaceDraftEntry => ({ draft, placeId: newId(), baseVersion: null })

  if (!stored) return open(asNew(empty), null)
  const saved = places.find((place) => place.id === stored.placeId)
  if (!saved) {
    // Chưa lên server (giữ id cũ để gửi lại không trùng), hoặc đã lên rồi bị xóa (baseVersion không còn null).
    return stored.baseVersion === null
      ? open(stored, { kind: 'restored' })
      : open(asNew(stored.draft), { kind: 'deleted' })
  }
  // id đã có trên server: lần lưu trước đã xong mà mất phản hồi.
  if (isSameContent(stored.draft, saved)) return open(asNew(empty), null)
  // Tên khác là đang gõ quán khác: phải có id mới, không thì đè lên quán đã lưu.
  if (!isSameName(stored.draft.name, saved.name)) return open(asNew(stored.draft), { kind: 'restored' })
  return {
    ...open(asNew(empty), { kind: 'moved', name: saved.name, placeId: saved.id }),
    // Quán vừa tạo có phiên bản 1; máy khác đã sửa tiếp thì form sửa sẽ báo.
    handOff: { ...stored, baseVersion: stored.baseVersion ?? 1 },
  }
}

export function openEditForm(stored: PlaceDraftEntry | null, place: Place): FormState {
  const saved = draftFromPlace(place)
  const entry = { draft: saved, placeId: place.id, baseVersion: place.version }
  // Khác id là nháp của lần "thêm lại" một quán đã xóa, không phải của quán này.
  if (!stored || stored.placeId !== place.id || isSameContent(stored.draft, place)) {
    return { entry, baseline: saved, notice: null }
  }
  if (stored.baseVersion === place.version) return { entry: stored, baseline: saved, notice: { kind: 'restored' } }
  return { entry: stored, baseline: null, notice: { kind: 'stale' } }
}

/** Lưu bị PL_CONFLICT. saved là bản mới nhất của quán mang đúng id vừa gửi. */
export function resolveConflict(state: FormState, saved: Place, newId: () => string): FormState {
  const latest = draftFromPlace(saved)
  const { entry, baseline } = state
  if (entry.baseVersion === null) {
    // Đang thêm mà id đã có: lần bấm trước đã ghi xong, mất phản hồi, rồi người dùng gõ tiếp.
    if (!isSameName(entry.draft.name, saved.name)) {
      return { entry: { ...entry, placeId: newId() }, baseline, notice: { kind: 'splitOff', name: saved.name } }
    }
    return { entry: { ...entry, baseVersion: saved.version }, baseline: latest, notice: { kind: 'alreadySaved' } }
  }
  return {
    entry: {
      ...entry,
      draft: baseline ? mergeDraft(baseline, entry.draft, latest) : entry.draft,
      baseVersion: saved.version,
    },
    baseline: latest,
    notice: { kind: baseline ? 'merged' : 'conflict' },
  }
}

/** Quán không còn trên server: giữ nguyên chữ, lần Lưu tới tạo một quán mới. */
export function resolveDeleted(state: FormState, newId: () => string): FormState {
  return {
    entry: { draft: state.entry.draft, placeId: newId(), baseVersion: null },
    baseline: null,
    notice: { kind: 'deleted' },
  }
}

/**
 * Mở form sửa một quán không còn trong danh sách mà máy còn chữ đang sửa (máy khác xóa rồi trang tải lại): không thế
 * thì chữ nằm trong máy mà không màn hình nào đọc tới. stored là bản nháp nằm dưới id trên đường dẫn, nhưng nó có thể
 * đã chuyển sang một id khác từ lần trước.
 */
export function openDeletedForm(
  stored: PlaceDraftEntry,
  newId: () => string,
  places: readonly Place[] = [],
): FormState {
  const added = places.find((place) => place.id === stored.placeId)
  const asNew = (): PlaceDraftEntry => ({ draft: stored.draft, placeId: newId(), baseVersion: null })
  if (added) {
    // Còn tưởng là chưa lưu mà tên đang nhập đã khác thì chữ đó là của quán khác, như ở openNewForm và
    // resolveConflict: mở form sửa thì lần lưu sau đè mất quán vừa thêm lại.
    if (stored.baseVersion === null && !isSameName(stored.draft.name, added.name)) {
      return { entry: asNew(), baseline: null, notice: { kind: 'splitOff', name: added.name } }
    }
    // Id mới đó đã lên server (thêm lại xong, rồi mất phản hồi hoặc sửa tiếp): sửa đúng quán đó, đổi id nữa là thành
    // hai. Quán vừa tạo có phiên bản 1; máy khác đã sửa tiếp thì form sửa sẽ báo.
    return openEditForm({ ...stored, baseVersion: stored.baseVersion ?? 1 }, added)
  }
  // Đã thành quán mới mà chưa lên server: giữ id, để bấm Lưu lại không tạo trùng.
  return { entry: stored.baseVersion === null ? stored : asNew(), baseline: null, notice: { kind: 'deleted' } }
}
