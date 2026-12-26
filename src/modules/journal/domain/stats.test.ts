import { describe, expect, it } from 'vitest'
import { currentStreak, longestStreak, monthGrid, monthProgress } from '@/modules/journal/domain/stats'

const SIX_DAYS = ['2026-12-21', '2026-12-22', '2026-12-23', '2026-12-24', '2026-12-25', '2026-12-26']

describe('currentStreak', () => {
  it('hôm nay chưa viết thì tính tới hôm qua', () => {
    expect(currentStreak(new Set(SIX_DAYS), '2026-12-27')).toBe(6)
  })

  it('hôm nay đã viết thì tính cả hôm nay', () => {
    expect(currentStreak(new Set([...SIX_DAYS, '2026-12-27']), '2026-12-27')).toBe(7)
  })

  it('bỏ cả hôm qua thì chuỗi bằng 0', () => {
    expect(currentStreak(new Set(SIX_DAYS), '2026-12-28')).toBe(0)
  })

  it('vắt qua năm', () => {
    expect(currentStreak(new Set(['2026-12-30', '2026-12-31', '2027-01-01']), '2027-01-01')).toBe(3)
  })
})

describe('longestStreak', () => {
  it('chuỗi dài nhất, vắt qua tháng', () => {
    const days = ['2026-11-29', '2026-11-30', '2026-12-01', '2026-12-05', '2026-12-06']
    expect(longestStreak(new Set(days))).toBe(3)
    expect(longestStreak(new Set())).toBe(0)
  })
})

describe('monthProgress', () => {
  const written = new Set(['2026-12-01', '2026-12-26', '2026-11-30'])

  it('tháng này tính tới hôm nay, tháng cũ cả tháng, tháng sau chưa có ngày nào', () => {
    expect(monthProgress(written, '2026-12', '2026-12-27')).toEqual({ written: 2, elapsed: 27 })
    expect(monthProgress(written, '2026-11', '2026-12-27')).toEqual({ written: 1, elapsed: 30 })
    expect(monthProgress(written, '2027-01', '2026-12-27')).toEqual({ written: 0, elapsed: 0 })
  })
})

describe('monthGrid', () => {
  it('tuần bắt đầu từ thứ Hai, ô trống ở đầu và cuối', () => {
    const december = monthGrid('2026-12')
    expect(december.slice(0, 2)).toEqual([null, '2026-12-01'])
    expect(december.length % 7).toBe(0)
    expect(december.filter(Boolean)).toHaveLength(31)
    expect(monthGrid('2027-02')).toHaveLength(28)
    expect(monthGrid('2027-02')[0]).toBe('2027-02-01')
  })
})
