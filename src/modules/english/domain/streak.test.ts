import { describe, expect, test } from 'vitest'
import { currentStreak, longestStreak } from '@/modules/english/domain/streak'

const TODAY = '2026-12-27'

describe('chuỗi ngày học', () => {
  test('đếm liền tới hôm nay', () => {
    expect(currentStreak(['2026-12-25', '2026-12-26', TODAY], TODAY)).toBe(3)
  })

  test('hôm nay chưa học nhưng hôm qua đã học thì chuỗi vẫn còn', () => {
    expect(currentStreak(['2026-12-25', '2026-12-26'], TODAY)).toBe(2)
  })

  test('đứt từ hôm kia trở về trước thì bằng 0', () => {
    expect(currentStreak(['2026-12-24'], TODAY)).toBe(0)
    expect(currentStreak([], TODAY)).toBe(0)
  })

  test('kỷ lục là đoạn liền dài nhất, không cần sắp sẵn', () => {
    expect(longestStreak(['2026-12-11', '2026-12-01', '2026-12-03', '2026-12-02', '2026-12-10'])).toBe(3)
    expect(longestStreak(['2026-12-31', '2027-01-01'])).toBe(2)
    expect(longestStreak([])).toBe(0)
  })
})
