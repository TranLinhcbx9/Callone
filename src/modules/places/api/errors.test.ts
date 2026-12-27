// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import { PL_ERROR_CODES, PL_INVALID_REASONS, type PlErrorCode } from '@/modules/places/api/contract'
import {
  PLACES_ERROR_MESSAGES,
  describeInvalid,
  getConflictDetail,
  getInvalidDetail,
  getPlacesErrorMessage,
  isPlacesError,
} from '@/modules/places/api/errors'
import { COMMON_ERROR_MESSAGES, toAppError } from '@/shared/lib/errors'

const STATUS: Record<PlErrorCode, number> = {
  PL_LIST_NOT_FOUND: 404,
  PL_NOT_FOUND: 404,
  PL_CONFLICT: 409,
  PL_INVALID: 422,
  PL_LIMIT: 422,
  PL_RATE_LIMITED: 429,
}

/** Lỗi đúng như PostgREST trả về cho hàm raise 'PTxyz'. */
function postgrestError(code: PlErrorCode, detail?: unknown) {
  return {
    code: `PT${STATUS[code]}`,
    message: code,
    details: detail === undefined ? '' : JSON.stringify(detail),
    hint: null,
  }
}

const invalid = (field: string, reason: string) => postgrestError('PL_INVALID', { field, reason })

/** Mọi field mà hợp đồng mục 5 nhắc tới: tên tham số bỏ p_ và các khóa của p_data. */
const FIELDS = [
  'token',
  'new_token',
  'title',
  'data',
  'place_id',
  'op_id',
  'tokens',
  'name',
  'city',
  'status',
  'rating',
  'dish',
  'price_band',
  'meal_times',
  'tags',
  'address',
  'maps_url',
  'lat',
  'lng',
  'visited_month',
  'note',
  'hidden',
]

describe('getPlacesErrorMessage', () => {
  it('mọi mã lỗi đều có câu tiếng Việt riêng, không rơi vào câu lỗi lạ', () => {
    expect(Object.keys(PLACES_ERROR_MESSAGES).sort()).toEqual([...PL_ERROR_CODES].sort())
    for (const code of PL_ERROR_CODES) {
      const message = getPlacesErrorMessage(postgrestError(code))
      expect(message, code).toBe(PLACES_ERROR_MESSAGES[code])
      expect(message, code).not.toBe(COMMON_ERROR_MESSAGES.UNKNOWN)
    }
  })

  it('PL_LIMIT nói rõ giới hạn nào', () => {
    const message = (limit: unknown) => getPlacesErrorMessage(postgrestError('PL_LIMIT', { limit }))
    expect(message('places')).toBe('Danh sách đã đủ 500 quán.')
    expect(message('total')).toContain('đầy')
    expect(message('lạ')).toBe(PLACES_ERROR_MESSAGES.PL_LIMIT)
    expect(message(undefined)).toBe(PLACES_ERROR_MESSAGES.PL_LIMIT)
  })

  it('PL_CONFLICT phân biệt quán và link xem', () => {
    const message = (entity: string) =>
      getPlacesErrorMessage(postgrestError('PL_CONFLICT', { entity, current_version: 2 }))
    expect(message('place')).toContain('Quán')
    expect(message('list')).toContain('Link xem')
    expect(message('lạ')).toBe(PLACES_ERROR_MESSAGES.PL_CONFLICT)
  })

  it('lỗi mạng, app cũ, lỗi lạ dùng câu chung', () => {
    expect(getPlacesErrorMessage({ message: 'TypeError: Failed to fetch', code: '' })).toBe(
      COMMON_ERROR_MESSAGES.NETWORK,
    )
    expect(getPlacesErrorMessage({ code: 'PGRST202', message: 'x' })).toBe(COMMON_ERROR_MESSAGES.OUTDATED)
    expect(getPlacesErrorMessage(new Error('boom'))).toBe(COMMON_ERROR_MESSAGES.UNKNOWN)
    expect(getPlacesErrorMessage({ code: 'PT418', message: 'PL_MA_LA' })).toBe(COMMON_ERROR_MESSAGES.UNKNOWN)
  })
})

describe('PL_INVALID', () => {
  const message = (field: string, reason: string) => getPlacesErrorMessage(invalid(field, reason))

  it('dịch theo trường và lý do', () => {
    expect(message('name', 'required')).toBe('Nhập tên quán.')
    expect(message('title', 'too_long')).toBe('Tên danh sách tối đa 80 ký tự.')
    expect(message('address', 'required')).toContain('thẻ Google Maps')
    expect(message('maps_url', 'format')).toContain('Google Maps')
    expect(message('tags', 'too_many')).toBe('Tối đa 10 nhãn.')
    expect(message('note', 'too_long')).toBe('Ghi chú tối đa 1000 ký tự.')
    expect(message('dish', 'format')).toBe('Món nên gọi không đúng định dạng.')
  })

  it('token do client chọn: một câu chung cho format và id_taken', () => {
    for (const reason of ['format', 'id_taken']) {
      expect(message('token', reason), reason).toBe('Không tạo được link danh sách, thử lại nhé.')
      expect(message('new_token', reason), reason).toBe('Không đổi được link, thử lại nhé.')
    }
  })

  it('mọi tổ hợp trường và lý do đều ra câu tiếng Việt hoàn chỉnh', () => {
    for (const field of FIELDS) {
      for (const reason of PL_INVALID_REASONS) {
        const text = describeInvalid({ field, reason })
        expect(text, `${field}:${reason}`).toMatch(/\.$/)
        expect(text, `${field}:${reason}`).not.toMatch(/undefined|null|\$\{/)
        // Không trường nào của hợp đồng rơi vào nhãn chung "Dữ liệu không ..." vì thiếu tên.
        expect(text, `${field}:${reason}`).not.toMatch(/^Dữ liệu (không|quá|bị|nằm|đang|có) /)
      }
    }
  })

  it('trường hoặc lý do lạ vẫn có câu trả lời; thiếu chi tiết dùng câu mặc định', () => {
    expect(describeInvalid({ field: 'khong_ro', reason: 'required' })).toBe('Dữ liệu không được để trống.')
    expect(describeInvalid({ field: 'name', reason: 'ly_do_la' as never })).toBe(PLACES_ERROR_MESSAGES.PL_INVALID)
    for (const details of ['', 'không phải json', '{"field":"name"}', 'null']) {
      const error = { ...postgrestError('PL_INVALID'), details }
      expect(getPlacesErrorMessage(error), details).toBe(PLACES_ERROR_MESSAGES.PL_INVALID)
    }
  })
})

describe('đọc chi tiết lỗi', () => {
  it('getInvalidDetail', () => {
    expect(getInvalidDetail(toAppError(invalid('name', 'required'), 422))).toEqual({
      field: 'name',
      reason: 'required',
    })
    expect(getInvalidDetail(postgrestError('PL_CONFLICT'))).toBeNull()
    expect(getInvalidDetail(new Error('x'))).toBeNull()
  })

  it('getConflictDetail', () => {
    const conflict = postgrestError('PL_CONFLICT', { entity: 'place', current_version: 3 })
    expect(getConflictDetail(conflict)).toEqual({ entity: 'place', currentVersion: 3 })
    expect(getConflictDetail(postgrestError('PL_CONFLICT'))).toBeNull()
    expect(getConflictDetail(postgrestError('PL_CONFLICT', { entity: 'x', current_version: 3 }))).toBeNull()
    expect(getConflictDetail(postgrestError('PL_INVALID', { entity: 'place', current_version: 3 }))).toBeNull()
  })

  it('isPlacesError', () => {
    expect(isPlacesError(postgrestError('PL_LIST_NOT_FOUND'), 'PL_LIST_NOT_FOUND')).toBe(true)
    expect(isPlacesError(postgrestError('PL_LIST_NOT_FOUND'), 'PL_NOT_FOUND')).toBe(false)
  })
})
