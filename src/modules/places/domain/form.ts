/**
 * Form thêm và sửa quán: bản nháp giữ nguyên chữ đang gõ, parseDraft đổi nó thành dữ liệu gửi lên.
 * Luật kiểm giống pl_save_place (docs/contracts/places-api.md mục 3 và 6) để báo lỗi ngay ở đúng ô;
 * server vẫn là nơi kiểm cuối cùng.
 */
import { canonicalCity } from '@/modules/places/domain/city'
import { extractMapsUrl } from '@/modules/places/domain/mapsUrl'
import { caseKey, charLength, cleanText } from '@/modules/places/domain/text'
import type { MealTime, Place, PlaceInput, PlaceStatus, PriceBand } from '@/modules/places/domain/types'

export interface PlaceDraft {
  name: string
  city: string
  status: PlaceStatus
  rating: number | null
  dish: string
  priceBand: PriceBand | null
  mealTimes: MealTime[]
  tags: string[]
  address: string
  /** Thứ người dùng dán vào ô link Maps, có thể là cả đoạn chia sẻ. */
  mapsText: string
  lat: number | null
  lng: number | null
  /** YYYY-MM, rỗng là không ghi. */
  visitedMonth: string
  note: string
  hidden: boolean
}

/** Câu báo lỗi theo từng ô. Lỗi tọa độ nằm ở lat. */
export type DraftErrors = Partial<Record<keyof PlaceDraft, string>>

export const PRICE_BANDS: readonly { value: PriceBand; label: string }[] = [
  { value: 'u30', label: 'Dưới 30k' },
  { value: '30_60', label: '30–60k' },
  { value: '60_120', label: '60–120k' },
  { value: '120_250', label: '120–250k' },
  { value: 'o250', label: 'Trên 250k' },
]

export const MEAL_TIMES: readonly { value: MealTime; label: string }[] = [
  { value: 'morning', label: 'Sáng' },
  { value: 'noon', label: 'Trưa' },
  { value: 'afternoon', label: 'Chiều' },
  { value: 'evening', label: 'Tối' },
  { value: 'late', label: 'Khuya' },
]

/** Giới hạn của database, độ dài tính theo ký tự. */
export const PLACE_LIMITS = {
  name: 80,
  city: 60,
  dish: 200,
  address: 200,
  note: 1000,
  tags: 10,
  tag: 30,
} as const

/** Bản nháp mới. currentMonth là tháng hiện tại YYYY-MM theo giờ Việt Nam. */
export function emptyDraft(city: string, currentMonth: string): PlaceDraft {
  return {
    name: '',
    city,
    status: 'eaten',
    rating: null,
    dish: '',
    priceBand: null,
    mealTimes: [],
    tags: [],
    address: '',
    mapsText: '',
    lat: null,
    lng: null,
    visitedMonth: currentMonth,
    note: '',
    hidden: false,
  }
}

export function draftFromPlace(place: Place): PlaceDraft {
  return {
    name: place.name,
    city: place.city,
    status: place.status,
    rating: place.rating,
    dish: place.dish ?? '',
    priceBand: place.priceBand,
    mealTimes: [...place.mealTimes],
    tags: [...place.tags],
    address: place.address ?? '',
    mapsText: place.mapsUrl ?? '',
    lat: place.lat,
    lng: place.lng,
    visitedMonth: place.visitedMonth ?? '',
    note: place.note ?? '',
    hidden: place.hidden,
  }
}

/** Bỏ nhãn rỗng và nhãn trùng không phân biệt hoa thường, giữ cách viết gặp đầu tiên. */
function cleanTags(tags: readonly string[]): string[] {
  const unique = new Map<string, string>()
  for (const tag of tags.map(cleanText)) {
    if (tag !== '' && !unique.has(caseKey(tag))) unique.set(caseKey(tag), tag)
  }
  return [...unique.values()]
}

function isValidPoint(lat: number | null, lng: number | null): boolean {
  if (lat === null || lng === null) return lat === lng
  return Math.abs(lat) <= 90 && Math.abs(lng) <= 180
}

function isValidMonth(month: string): boolean {
  return /^(20\d{2}|2100)-(0[1-9]|1[0-2])$/.test(month)
}

export function parseDraft(draft: PlaceDraft): { ok: true; input: PlaceInput } | { ok: false; errors: DraftErrors } {
  const errors: DraftErrors = {}

  const name = cleanText(draft.name)
  if (name === '') errors.name = 'Nhập tên quán.'
  else if (charLength(name) > PLACE_LIMITS.name) errors.name = `Tên quán tối đa ${PLACE_LIMITS.name} ký tự.`

  const city = canonicalCity(draft.city)
  if (city === '') errors.city = 'Chọn hoặc nhập thành phố.'
  else if (charLength(city) > PLACE_LIMITS.city) errors.city = `Tên thành phố tối đa ${PLACE_LIMITS.city} ký tự.`

  /** Ô không bắt buộc: rỗng thành null. */
  const optional = (field: 'dish' | 'address' | 'note', label: string): string | null => {
    const value = cleanText(draft[field])
    if (charLength(value) > PLACE_LIMITS[field]) errors[field] = `${label} tối đa ${PLACE_LIMITS[field]} ký tự.`
    return value === '' ? null : value
  }
  const dish = optional('dish', 'Món nên gọi')
  const address = optional('address', 'Địa chỉ')
  const note = optional('note', 'Ghi chú')

  const { rating, lat, lng } = draft
  if (rating !== null && ![1, 2, 3, 4, 5].includes(rating)) errors.rating = 'Điểm từ 1 đến 5.'

  const tags = cleanTags(draft.tags)
  if (tags.length > PLACE_LIMITS.tags) errors.tags = `Tối đa ${PLACE_LIMITS.tags} nhãn.`
  else if (tags.some((tag) => charLength(tag) > PLACE_LIMITS.tag)) {
    errors.tags = `Mỗi nhãn tối đa ${PLACE_LIMITS.tag} ký tự.`
  }

  const mapsText = cleanText(draft.mapsText)
  const mapsUrl = mapsText === '' ? null : extractMapsUrl(mapsText)
  // Dán nhầm thì phải báo, không lặng lẽ bỏ mất link người dùng tưởng đã lưu.
  if (mapsText !== '' && mapsUrl === null) {
    errors.mapsText = 'Chỉ nhận link mở địa điểm trên Google Maps, không nhận link chỉ đường.'
  }

  if (!isValidPoint(lat, lng)) errors.lat = 'Vị trí không hợp lệ, hãy lấy lại.'

  // Quán muốn thử thì chưa ăn: bỏ tháng, kể cả tháng đã tự điền trước khi đổi sang Muốn thử.
  const visitedMonth = draft.status === 'eaten' ? cleanText(draft.visitedMonth) : ''
  if (visitedMonth !== '' && !isValidMonth(visitedMonth)) errors.visitedMonth = 'Tháng ăn không hợp lệ.'

  if (Object.keys(errors).length > 0) return { ok: false, errors }

  return {
    ok: true,
    input: {
      name,
      city,
      status: draft.status,
      rating,
      dish,
      priceBand: draft.priceBand,
      // Theo thứ tự trong ngày và không lặp.
      mealTimes: MEAL_TIMES.map((meal) => meal.value).filter((value) => draft.mealTimes.includes(value)),
      tags,
      address,
      mapsUrl,
      lat,
      lng,
      visitedMonth: visitedMonth === '' ? null : visitedMonth,
      note,
      hidden: draft.hidden,
    },
  }
}

/** "2026-03" thành "03/2026". Chuỗi lạ giữ nguyên. */
export function formatVisitedMonth(month: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(month)
  return match ? `${match[2]}/${match[1]}` : month
}
