/** Dữ liệu mẫu cho test của domain. Không import từ mã chạy thật. */
import type { Place } from '@/modules/places/domain/types'

/** Một quán đã ăn, chỉ có hai trường bắt buộc; test ghi đè phần nó cần. */
export function makePlace(overrides: Partial<Place> = {}): Place {
  return {
    id: '3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c',
    name: 'Bún bò cô Ba',
    city: 'Huế',
    status: 'eaten',
    rating: null,
    dish: null,
    priceBand: null,
    mealTimes: [],
    tags: [],
    address: null,
    mapsUrl: null,
    lat: null,
    lng: null,
    visitedMonth: null,
    note: null,
    hidden: false,
    mapCardOk: false,
    version: 1,
    updatedAt: '2026-12-27T10:00:00+00:00',
    ...overrides,
  }
}
