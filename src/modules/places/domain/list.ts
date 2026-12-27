/**
 * Lọc, tìm, sắp các quán đã tải về. Một danh sách tối đa 500 quán nên làm hết trên máy.
 */
import { normalizeSearch } from '@/shared/lib/text'
import { canonicalCity, cityKey } from '@/modules/places/domain/city'
import { caseKey, charLength } from '@/modules/places/domain/text'
import type { MealTime, Place, PlaceStatus } from '@/modules/places/domain/types'

/** null nghĩa là không lọc theo tiêu chí đó. */
export interface ListFilter {
  query: string
  city: string | null
  mealTime: MealTime | null
  tag: string | null
  status: PlaceStatus | null
}

/** Mọi chữ tìm được của một quán, đã bỏ dấu. */
function searchText(place: Place): string {
  return normalizeSearch([place.name, place.dish, ...place.tags, place.note, place.address].join(' '))
}

/** Mọi tiêu chí cùng phải đúng. Tìm không cần dấu: mỗi từ gõ vào phải có ở đâu đó trong quán. */
export function filterPlaces(places: readonly Place[], filter: ListFilter): Place[] {
  const words = normalizeSearch(filter.query).split(' ')
  const city = filter.city === null ? null : cityKey(filter.city)
  const tag = filter.tag === null ? null : caseKey(filter.tag)

  return places.filter((place) => {
    if (city !== null && cityKey(place.city) !== city) return false
    if (filter.mealTime !== null && !place.mealTimes.includes(filter.mealTime)) return false
    if (tag !== null && !place.tags.some((item) => caseKey(item) === tag)) return false
    if (filter.status !== null && place.status !== filter.status) return false
    const text = searchText(place)
    return words.every((word) => text.includes(word))
  })
}

/** Số mili giây của một mốc server trả về; không rõ thì coi là cũ nhất. */
function time(timestamp: string | null): number {
  // Postgres trả tới micro giây, Date.parse chỉ chắc chắn hiểu ba chữ số phần lẻ.
  const value = timestamp === null ? Number.NaN : Date.parse(timestamp.replace(/(\.\d{3})\d+/, '$1'))
  return Number.isNaN(value) ? 0 : value
}

/** Quán mới thêm hay mới sửa nằm trên. Cùng mili giây thì giữ thứ tự server (đã sắp theo micro giây). */
export function sortForOwner(places: readonly Place[]): Place[] {
  return [...places].sort((a, b) => time(b.updatedAt) - time(a.updatedAt))
}

const collator = new Intl.Collator('vi')

/** Cho người xem: điểm cao trước, rồi tháng ăn gần hơn, rồi theo tên. Chưa chấm, chưa ghi tháng thì xuống cuối. */
export function sortForViewer(places: readonly Place[]): Place[] {
  return [...places].sort(
    (a, b) =>
      (b.rating ?? 0) - (a.rating ?? 0) ||
      // YYYY-MM so theo chuỗi là đúng thứ tự thời gian, chuỗi rỗng đứng sau mọi tháng.
      collator.compare(b.visitedMonth ?? '', a.visitedMonth ?? '') ||
      collator.compare(a.name, b.name),
  )
}

/**
 * Các giá trị không lặp theo keyOf, hay gặp đứng trước rồi theo vần. Mỗi nhóm hiện bằng cách viết gặp nhiều nhất.
 */
function distinct(values: readonly string[], keyOf: (value: string) => string): string[] {
  const groups = new Map<string, Map<string, number>>()
  for (const value of values) {
    const key = keyOf(value)
    const spellings = groups.get(key) ?? new Map<string, number>()
    spellings.set(value, (spellings.get(value) ?? 0) + 1)
    groups.set(key, spellings)
  }
  return Array.from(groups.values(), (spellings) => {
    let label = ''
    let best = 0
    let total = 0
    for (const [spelling, uses] of spellings) {
      total += uses
      if (uses > best) {
        label = spelling
        best = uses
      }
    }
    return { label, total }
  })
    .sort((a, b) => b.total - a.total || collator.compare(a.label, b.label))
    .map((group) => group.label)
}

/** Các thành phố đang có trong danh sách, cho bộ lọc và ô chọn thành phố. */
export function cityOptions(places: readonly Place[]): string[] {
  return distinct(
    places.map((place) => canonicalCity(place.city)),
    cityKey,
  )
}

export function tagOptions(places: readonly Place[]): string[] {
  return distinct(
    places.flatMap((place) => place.tags),
    caseKey,
  )
}

const MIN_SIMILAR_LENGTH = 3

/** Hạng giống nhau giữa tên đang gõ và một tên đã lưu (đều đã bỏ dấu), null là không giống. */
function similarity(typed: string, saved: string): number | null {
  if (saved === typed) return 0
  if (saved.startsWith(typed)) return 1
  if (saved.includes(typed)) return 2
  // Gõ dài hơn tên đã lưu ("... cơ sở 2"): chỉ tính khi tên đã lưu nằm trọn theo từng từ.
  if (charLength(saved) >= MIN_SIMILAR_LENGTH && ` ${typed} `.includes(` ${saved} `)) return 3
  return null
}

/** Quán đã có với tên giống tên đang gõ, để gợi ý mở thay vì thêm trùng. Gõ từ 3 ký tự mới gợi ý. */
export function similarPlaces(places: readonly Place[], name: string): Place[] {
  const typed = normalizeSearch(name)
  if (charLength(typed) < MIN_SIMILAR_LENGTH) return []
  return places
    .flatMap((place) => {
      const rank = similarity(typed, normalizeSearch(place.name))
      return rank === null ? [] : [{ place, rank }]
    })
    .sort((a, b) => a.rank - b.rank)
    .map((entry) => entry.place)
}
