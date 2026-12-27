import { describe, expect, it } from 'vitest'
import {
  countWords,
  dateTitle,
  entryLocation,
  formatMonth,
  hourOfLabel,
  isMonth,
  monthOf,
  sanitizeText,
  shiftMonth,
  timeLabel,
} from '@/modules/journal/domain/entry'

describe('entryLocation', () => {
  it('thư mục theo năm và tháng hai chữ số, tên file ngày-tháng-năm', () => {
    expect(entryLocation('2026-12-05')).toEqual({
      year: '2026',
      month: '2026-12',
      monthFolderName: 'Tháng 12',
      documentName: '05-12-2026',
    })
    expect(entryLocation('2027-02-09').monthFolderName).toBe('Tháng 02')
  })
})

describe('tháng', () => {
  it('chuyển tháng vắt qua năm', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01')
    expect(shiftMonth('2027-01', -1)).toBe('2026-12')
  })

  it('nhận đúng dạng YYYY-MM và đọc ra tiếng Việt', () => {
    expect([isMonth('2026-12'), isMonth('2026-13'), isMonth('2026-1'), isMonth(null)]).toEqual([true, false, false, false])
    expect(monthOf('2026-12-27')).toBe('2026-12')
    expect(formatMonth('2026-02')).toBe('Tháng 2, 2026')
  })
})

describe('giờ và ngày', () => {
  it('dòng ngày đầu file ghi đủ thứ, ngày, tháng, năm', () => {
    expect(dateTitle('2026-12-26')).toBe('Thứ Bảy, 26 tháng 12, 2026')
  })

  it('giờ theo Việt Nam, kể cả khi giờ UTC còn là hôm trước', () => {
    const now = new Date('2026-12-26T17:05:00Z')
    expect(timeLabel('2026-12-27', now)).toBe('00:05')
  })

  it('viết cho ngày cũ thì ghi rõ ngày và giờ viết', () => {
    expect(timeLabel('2026-12-25', new Date('2026-12-29T01:15:00Z'))).toBe('Viết bù 29/12, 08:15')
  })
})

describe('hourOfLabel', () => {
  it('lấy giờ viết từ dòng giờ, kể cả dòng viết bù', () => {
    expect([hourOfLabel('00:05'), hourOfLabel('Viết bù 29/12, 08:15')]).toEqual([0, 8])
  })
})

describe('chữ người viết', () => {
  it('bỏ ký tự Google Docs sẽ tự bỏ, dòng trống đầu và khoảng trắng cuối, giữ lề đầu dòng', () => {
    expect(sanitizeText('\n a\r\nb\u0007\u000c\uE000  \n\n')).toBe(' a\nb')
  })

  it('đếm chữ theo khoảng trắng', () => {
    expect(countWords('  Hôm nay   trời đẹp.\nĐi dạo ')).toBe(6)
    expect(countWords('  \n ')).toBe(0)
  })
})
