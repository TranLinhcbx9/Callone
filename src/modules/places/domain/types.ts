/**
 * Model phía client của module Quán ăn, đặt tên camelCase.
 * api/ chuyển JSON trên đường truyền (docs/contracts/places-api.md mục 4) sang các kiểu này,
 * component trong components/ nhận chúng qua props.
 */

export type Role = 'edit' | 'view'

export type PlaceStatus = 'eaten' | 'want'

/** Mức giá một người, tính bằng nghìn đồng: dưới 30, 30–60, 60–120, 120–250, trên 250. */
export type PriceBand = 'u30' | '30_60' | '60_120' | '120_250' | 'o250'

export type MealTime = 'morning' | 'noon' | 'afternoon' | 'evening' | 'late'

/** Những gì chủ danh sách nhập cho một quán, đúng các khóa pl_save_place nhận. */
export interface PlaceInput {
  name: string
  city: string
  status: PlaceStatus
  /** Điểm chủ danh sách tự chấm, 1 tới 5. Không phải sao Google. */
  rating: number | null
  dish: string | null
  priceBand: PriceBand | null
  mealTimes: MealTime[]
  tags: string[]
  address: string | null
  mapsUrl: string | null
  /** lat và lng cùng null hoặc cùng có. */
  lat: number | null
  lng: number | null
  /** YYYY-MM */
  visitedMonth: string | null
  note: string | null
  /** Ẩn khỏi link xem. */
  hidden: boolean
}

export interface Place extends PlaceInput {
  id: string
  /** Chủ đã xác nhận thẻ Google Maps hiện đúng quán. */
  mapCardOk: boolean
  /** null với người xem: server không gửi phiên bản cho quyền xem. */
  version: number | null
  /** null với người xem: server không gửi thời điểm cho quyền xem. */
  updatedAt: string | null
}

export interface PlaceList {
  role: Role
  id: string
  title: string
  /** Chỉ người sửa nhận được, người xem là null. */
  viewToken: string | null
  viewVersion: number | null
  places: Place[]
}

/** Một dòng ở trang module, lấy từ pl_get_lists. */
export interface ListSummary {
  token: string
  id: string
  role: Role
  title: string
  /** Đếm đúng tập quán mà quyền đó thấy. */
  placeCount: number
}

/** Hồ sơ của tài khoản đang đăng nhập. */
export interface Profile {
  userId: string
  name: string
  avatarUrl: string | null
  visibility: 'public' | 'private'
}

/** Một danh sách thuộc tài khoản (pl_my_lists). */
export interface MyList {
  id: string
  title: string
  placeCount: number
}

/** Một người ở phần "Mọi người". */
export interface PublicProfileSummary {
  userId: string
  name: string
  avatarUrl: string | null
  placeCount: number
  cities: string[]
}

/** Trang hồ sơ công khai: chỉ quán đã ăn và không ẩn. */
export interface PublicProfile {
  userId: string
  name: string
  avatarUrl: string | null
  places: Place[]
}
