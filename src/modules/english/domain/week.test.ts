import { describe, expect, it } from 'vitest'
import { weekOf } from '@/modules/english/domain/week'

const dates = (today: string) => weekOf(today, []).map((cell) => cell.date)

describe('weekOf', () => {
  it('từ T2 đến CN, đánh dấu ngày đã học, hôm nay và ngày chưa tới', () => {
    const week = weekOf('2026-10-28', ['2026-10-26', '2026-10-28', '2026-10-20'])
    expect(week.map((cell) => cell.label)).toEqual(['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'])
    expect(week.map((cell) => cell.studied)).toEqual([true, false, true, false, false, false, false])
    expect(week.map((cell) => cell.isToday)).toEqual([false, false, true, false, false, false, false])
    expect(week.map((cell) => cell.future)).toEqual([false, false, false, true, true, true, true])
  })

  it('Chủ nhật vẫn thuộc tuần bắt đầu từ thứ Hai trước đó', () => {
    expect(dates('2026-11-01')).toEqual(dates('2026-10-26'))
    expect(dates('2026-11-01').at(-1)).toBe('2026-11-01')
    expect(dates('2026-11-02')[0]).toBe('2026-11-02')
  })

  it('qua tháng và qua năm', () => {
    expect(dates('2026-10-01')).toEqual([
      '2026-09-28', '2026-09-29', '2026-09-30', '2026-10-01', '2026-10-02', '2026-10-03', '2026-10-04',
    ])
    expect(dates('2027-01-01')).toEqual([
      '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02', '2027-01-03',
    ])
  })
})
