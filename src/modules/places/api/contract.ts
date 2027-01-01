/**
 * Hợp đồng API module Quán ăn, phía client.
 *
 * Nguồn sự thật là docs/contracts/places-api.md. Đổi gì ở đây phải đổi cả SQL và tài liệu, và hỏi chủ repo trước.
 * Các kiểu ở đây mô tả JSON đi trên dây, đặt tên snake_case giống database. api/mappers.ts đổi chúng sang model
 * camelCase trong domain/types.ts trước khi đưa lên UI.
 */
import type { MealTime, PlaceStatus, PriceBand, Role } from '@/modules/places/domain/types'

export const SNAPSHOT_VERSION = 1

/** Token sửa và token xem: 24 ký tự base64url. Cũng là dạng p_token và p_new_token hợp lệ. */
export const TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/

/** Id danh sách (uuid). Chủ đăng nhập dùng nó thay cho token sửa; một mình nó không cho quyền gì. */
export const LIST_ID_PATTERN = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}$/

/** Một quán như người xem nhận được (mục 4 của hợp đồng): đúng các khóa này, không hơn. */
export interface ViewerPlaceDto {
  id: string
  name: string
  city: string
  rating: number | null
  dish: string | null
  price_band: PriceBand | null
  meal_times: MealTime[]
  tags: string[]
  address: string | null
  maps_url: string | null
  lat: number | null
  lng: number | null
  /** YYYY-MM */
  visited_month: string | null
  note: string | null
  map_card_ok: boolean
}

/** Người sửa nhận thêm phiên bản, trạng thái, cờ ẩn và thời điểm. */
export interface OwnerPlaceDto extends ViewerPlaceDto {
  version: number
  status: PlaceStatus
  hidden: boolean
  created_at: string
  updated_at: string
}

export interface OwnerSnapshotDto {
  v: typeof SNAPSHOT_VERSION
  role: 'edit'
  /** view_token null khi mở bằng id danh sách: server không có token gốc để tính link xem. */
  list: { id: string; title: string; view_token: string | null; view_version: number; updated_at: string }
  /** Sắp theo updated_at giảm dần rồi id. */
  places: OwnerPlaceDto[]
}

export interface ViewerSnapshotDto {
  v: typeof SNAPSHOT_VERSION
  role: 'view'
  list: { id: string; title: string }
  /** Chỉ quán đã ăn và không ẩn, sắp theo id (client tự sắp lại). */
  places: ViewerPlaceDto[]
}

/** Toàn bộ một danh sách theo quyền của token. Mọi hàm ghi (trừ pl_delete_list) đều trả lại snapshot mới nhất. */
export type SnapshotDto = OwnerSnapshotDto | ViewerSnapshotDto

export interface ListSummaryDto {
  token: string
  id: string
  role: Role
  title: string
  place_count: number
}

export type Visibility = 'public' | 'private'

/** pl_upsert_profile và pl_set_visibility. */
export interface ProfileDto {
  v: typeof SNAPSHOT_VERSION
  user_id: string
  name: string
  avatar_url: string | null
  visibility: Visibility
}

export interface MyListsDto {
  v: typeof SNAPSHOT_VERSION
  lists: { id: string; title: string; place_count: number }[]
}

export interface PublicProfilesDto {
  v: typeof SNAPSHOT_VERSION
  profiles: { user_id: string; name: string; avatar_url: string | null; place_count: number; cities: string[] }[]
}

export interface PublicProfileDto {
  v: typeof SNAPSHOT_VERSION
  profile: { user_id: string; name: string; avatar_url: string | null }
  places: ViewerPlaceDto[]
}

/**
 * Chữ ký các hàm của đợt tài khoản. Khai ở đây vì database.types.ts chưa sinh lại được (không có Supabase local);
 * sinh lại rồi thì hai bên phải khớp.
 */
export type AccountFunctions = {
  pl_upsert_profile: { Args: Record<PropertyKey, never>; Returns: unknown }
  pl_set_visibility: { Args: { p_visibility: Visibility }; Returns: unknown }
  pl_claim_list: { Args: { p_token: string }; Returns: unknown }
  pl_my_lists: { Args: Record<PropertyKey, never>; Returns: unknown }
  pl_public_profiles: { Args: Record<PropertyKey, never>; Returns: unknown }
  pl_public_profile: { Args: { p_user_id: string }; Returns: unknown }
}

/**
 * p_data của pl_save_place. Khóa tùy chọn vắng mặt nghĩa là xóa giá trị đó.
 * Khai báo bằng type (không phải interface) để gán được vào kiểu Json của supabase-js.
 */
export type PlaceDataDto = {
  name: string
  city: string
  status: PlaceStatus
  rating?: number
  dish?: string
  price_band?: PriceBand
  meal_times: MealTime[]
  tags: string[]
  address?: string
  maps_url?: string
  lat?: number
  lng?: number
  visited_month?: string
  note?: string
  hidden: boolean
}

export const PL_ERROR_CODES = [
  'PL_LIST_NOT_FOUND',
  'PL_NOT_FOUND',
  'PL_CONFLICT',
  'PL_INVALID',
  'PL_LIMIT',
  'PL_RATE_LIMITED',
] as const
export type PlErrorCode = (typeof PL_ERROR_CODES)[number]

export const PL_INVALID_REASONS = [
  'required',
  'too_long',
  'format',
  'out_of_range',
  'duplicate',
  'too_many',
  'id_taken',
] as const
export type PlInvalidReason = (typeof PL_INVALID_REASONS)[number]

/** Chi tiết của PL_INVALID. field là tên tham số bỏ tiền tố p_, hoặc tên khóa trong p_data. */
export interface PlInvalidDetail {
  field: string
  reason: PlInvalidReason
}

/** Chi tiết của PL_LIMIT: 500 quán một danh sách (places) hoặc trần toàn hệ thống (total). */
export interface PlLimitDetail {
  limit: 'places' | 'total'
}

/** Giới hạn không thuộc form quán (giới hạn của form nằm ở domain/form.ts). */
export const PL_LIMITS = {
  listTitle: 80,
  placesPerList: 500,
  tokensPerLookup: 50,
} as const
