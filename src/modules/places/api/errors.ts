/**
 * Dịch lỗi của module Quán ăn sang tiếng Việt.
 * Server raise lỗi với message là mã PL_*, detail là JSON ({ field, reason } cho PL_INVALID, { limit } cho PL_LIMIT,
 * { entity, current_version } cho PL_CONFLICT, { entity } cho PL_NOT_FOUND).
 * Lỗi mạng, app cũ và lỗi lạ dùng câu chung của shared/lib/errors.
 */
import {
  PL_LIMITS,
  type PlErrorCode,
  type PlInvalidDetail,
  type PlInvalidReason,
  type PlLimitDetail,
} from '@/modules/places/api/contract'
import { PLACE_LIMITS } from '@/modules/places/domain/form'
import { getErrorMessage, toAppError, type AppError } from '@/shared/lib/errors'

/** Câu mặc định cho từng mã lỗi, dùng khi không có chi tiết hoặc chi tiết lạ. */
export const PLACES_ERROR_MESSAGES: Readonly<Record<PlErrorCode, string>> = {
  PL_LIST_NOT_FOUND: 'Không tìm thấy danh sách. Link có thể đã được đổi hoặc danh sách đã bị xóa.',
  PL_NOT_FOUND: 'Quán này không còn nữa. Có thể đã bị xóa ở máy khác.',
  PL_CONFLICT: 'Dữ liệu vừa được sửa ở máy khác. Xem lại rồi thử lại.',
  PL_INVALID: 'Dữ liệu chưa hợp lệ. Kiểm tra lại rồi thử lần nữa.',
  PL_LIMIT: 'Đã vượt giới hạn cho phép.',
  PL_RATE_LIMITED: 'Tạo danh sách hơi nhiều, thử lại sau ít phút.',
}

const LIMIT_MESSAGES: Readonly<Record<PlLimitDetail['limit'], string>> = {
  places: `Danh sách đã đủ ${PL_LIMITS.placesPerList} quán.`,
  total: 'Kho quán chung đã đầy, chưa thêm được quán mới.',
}

const CONFLICT_MESSAGES: Readonly<Record<'place' | 'list', string>> = {
  place: 'Quán này vừa được sửa ở máy khác. Xem lại rồi lưu lần nữa.',
  list: 'Link xem vừa được đổi ở máy khác. Xem lại rồi thử lại.',
}

/** Tên trường hiện cho người dùng, khóa là tên tham số bỏ tiền tố p_ hoặc tên khóa trong p_data. */
const FIELD_LABELS: Readonly<Record<string, string>> = {
  token: 'Link danh sách',
  new_token: 'Link mới',
  title: 'Tên danh sách',
  data: 'Dữ liệu quán',
  place_id: 'Quán',
  op_id: 'Lần đổi link',
  tokens: 'Danh sách đã lưu',
  name: 'Tên quán',
  city: 'Thành phố',
  status: 'Trạng thái',
  rating: 'Điểm',
  dish: 'Món nên gọi',
  price_band: 'Mức giá',
  meal_times: 'Buổi',
  tags: 'Nhãn',
  address: 'Địa chỉ',
  maps_url: 'Link Google Maps',
  lat: 'Vị trí',
  lng: 'Vị trí',
  visited_month: 'Tháng ăn',
  note: 'Ghi chú',
  hidden: 'Ẩn khỏi link xem',
}

const REASON_TEMPLATES: Readonly<Record<PlInvalidReason, (label: string) => string>> = {
  required: (label) => `${label} không được để trống.`,
  too_long: (label) => `${label} quá dài.`,
  format: (label) => `${label} không đúng định dạng.`,
  out_of_range: (label) => `${label} nằm ngoài khoảng cho phép.`,
  duplicate: (label) => `${label} bị trùng.`,
  too_many: (label) => `${label} có quá nhiều mục.`,
  id_taken: () => 'Mã này đã được dùng ở nơi khác. Thử lại.',
}

/** Câu riêng cho những tổ hợp hay gặp, khóa dạng "field:reason". Cùng cách nói với domain/form.ts. */
const INVALID_OVERRIDES: Readonly<Record<string, string>> = {
  'title:required': 'Nhập tên danh sách.',
  'title:too_long': `Tên danh sách tối đa ${PL_LIMITS.listTitle} ký tự.`,
  'name:required': 'Nhập tên quán.',
  'name:too_long': `Tên quán tối đa ${PLACE_LIMITS.name} ký tự.`,
  'city:required': 'Chọn hoặc nhập thành phố.',
  'city:too_long': `Tên thành phố tối đa ${PLACE_LIMITS.city} ký tự.`,
  'rating:out_of_range': 'Điểm từ 1 đến 5.',
  'dish:too_long': `Món nên gọi tối đa ${PLACE_LIMITS.dish} ký tự.`,
  'address:too_long': `Địa chỉ tối đa ${PLACE_LIMITS.address} ký tự.`,
  // pl_set_map_card bật thẻ cho quán chưa có địa chỉ.
  'address:required': 'Nhập địa chỉ rồi mới bật được thẻ Google Maps.',
  'note:too_long': `Ghi chú tối đa ${PLACE_LIMITS.note} ký tự.`,
  'tags:too_many': `Tối đa ${PLACE_LIMITS.tags} nhãn.`,
  'tags:too_long': `Mỗi nhãn tối đa ${PLACE_LIMITS.tag} ký tự.`,
  'tags:duplicate': 'Có hai nhãn trùng nhau.',
  'maps_url:format': 'Chỉ nhận link mở địa điểm trên Google Maps, không nhận link chỉ đường.',
  'lat:out_of_range': 'Vị trí không hợp lệ, hãy lấy lại.',
  'lng:out_of_range': 'Vị trí không hợp lệ, hãy lấy lại.',
  'tokens:too_many': `Chỉ xem được tối đa ${PL_LIMITS.tokensPerLookup} danh sách cùng lúc.`,
  // Token do client chọn: chỉ xảy ra khi client có lỗi hoặc trùng token (gần như không thể), nên một câu chung.
  'token:format': 'Không tạo được link danh sách, thử lại nhé.',
  'token:id_taken': 'Không tạo được link danh sách, thử lại nhé.',
  'new_token:format': 'Không đổi được link, thử lại nhé.',
  'new_token:id_taken': 'Không đổi được link, thử lại nhé.',
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

/** Chi tiết của PL_INVALID nếu đúng dạng { field, reason }, để form tô đỏ đúng ô. */
export function getInvalidDetail(error: unknown): PlInvalidDetail | null {
  const appError = toAppError(error)
  if (appError.code !== 'PL_INVALID' || !isRecord(appError.detail)) return null
  const { field, reason } = appError.detail
  if (typeof field !== 'string' || typeof reason !== 'string') return null
  return { field, reason: reason as PlInvalidReason }
}

/** Đối tượng bị xung đột và phiên bản hiện tại trên server, hoặc null nếu không phải PL_CONFLICT đủ chi tiết. */
export function getConflictDetail(error: unknown): { entity: 'place' | 'list'; currentVersion: number } | null {
  const appError = toAppError(error)
  if (appError.code !== 'PL_CONFLICT' || !isRecord(appError.detail)) return null
  const { entity, current_version: currentVersion } = appError.detail
  if ((entity !== 'place' && entity !== 'list') || typeof currentVersion !== 'number') return null
  return { entity, currentVersion }
}

export function isPlacesError(error: unknown, code: PlErrorCode): error is AppError {
  return toAppError(error).code === code
}

/** Câu tiếng Việt cho một lỗi PL_INVALID theo từng trường và lý do. */
export function describeInvalid(detail: PlInvalidDetail): string {
  const override = INVALID_OVERRIDES[`${detail.field}:${detail.reason}`]
  if (override) return override
  const template = REASON_TEMPLATES[detail.reason] as ((label: string) => string) | undefined
  if (!template) return PLACES_ERROR_MESSAGES.PL_INVALID
  return template(FIELD_LABELS[detail.field] ?? 'Dữ liệu')
}

function describeApp(error: AppError): string | null {
  switch (error.code) {
    case 'PL_INVALID': {
      const invalid = getInvalidDetail(error)
      return invalid ? describeInvalid(invalid) : null
    }
    case 'PL_LIMIT': {
      const limit = isRecord(error.detail) ? error.detail.limit : null
      return typeof limit === 'string' ? (LIMIT_MESSAGES[limit as PlLimitDetail['limit']] ?? null) : null
    }
    case 'PL_CONFLICT': {
      const conflict = getConflictDetail(error)
      return conflict ? CONFLICT_MESSAGES[conflict.entity] : null
    }
    default:
      return null
  }
}

/** Câu báo lỗi tiếng Việt cho mọi lỗi từ tầng api: lỗi nghiệp vụ PL_*, lỗi mạng, app cũ, lỗi lạ. */
export function getPlacesErrorMessage(error: unknown): string {
  const appError = toAppError(error)
  const specific = appError.kind === 'app' ? describeApp(appError) : null
  return specific ?? getErrorMessage(appError, PLACES_ERROR_MESSAGES)
}
