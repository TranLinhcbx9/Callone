import { describe, expect, test } from 'vitest'
import { isDue, practice, review, startLearning, wordStatus } from '@/modules/english/domain/schedule'
import type { LearningProgress } from '@/modules/english/domain/types'

const TODAY = '2026-12-27'

function learning(box: number, due: string = TODAY): LearningProgress {
  return { status: 'learning', box, due, since: '2026-11-01' }
}

describe('lịch ôn', () => {
  test('từ mới vào mức 1, hẹn ngày mai', () => {
    expect(startLearning(TODAY)).toEqual({ status: 'learning', box: 1, due: '2026-12-28', since: TODAY })
  })

  test('đúng thì lên một mức, khoảng cách giãn 3, 7, 14, 30, 60 ngày và dừng ở mức 6', () => {
    let progress = startLearning(TODAY)
    const steps: [number, string][] = []
    for (let i = 0; i < 6; i++) {
      progress = review(progress, true, TODAY)
      steps.push([progress.box, progress.due])
    }
    expect(steps).toEqual([
      [2, '2026-12-30'],
      [3, '2027-01-03'],
      [4, '2027-01-10'],
      [5, '2027-01-26'],
      [6, '2027-02-25'],
      [6, '2027-02-25'],
    ])
  })

  test('sai thì về mức 1, hẹn ngày mai, giữ ngày bắt đầu học', () => {
    expect(review(learning(5), false, TODAY)).toEqual({ status: 'learning', box: 1, due: '2026-12-28', since: '2026-11-01' })
  })

  test('ôn thêm: đúng thì giữ nguyên lịch, sai thì về mức 1', () => {
    const progress = learning(4, '2027-01-05')
    expect(practice(progress, true, TODAY)).toBe(progress)
    expect(practice(progress, false, TODAY)).toEqual({ status: 'learning', box: 1, due: '2026-12-28', since: '2026-11-01' })
  })

  test('đến hạn khi ngày hẹn không sau hôm nay; từ mới và từ bỏ qua không đến hạn', () => {
    expect(isDue(learning(2, '2026-12-26'), TODAY)).toBe(true)
    expect(isDue(learning(2, TODAY), TODAY)).toBe(true)
    expect(isDue(learning(2, '2026-12-28'), TODAY)).toBe(false)
    expect(isDue({ status: 'known', since: TODAY }, TODAY)).toBe(false)
    expect(isDue(undefined, TODAY)).toBe(false)
  })

  test('trạng thái: mới, đang học, đã thuộc ở mức 6, bỏ qua', () => {
    expect(wordStatus(undefined)).toBe('new')
    expect(wordStatus(learning(1))).toBe('learning')
    expect(wordStatus(learning(5))).toBe('learning')
    expect(wordStatus(learning(6))).toBe('mastered')
    expect(wordStatus({ status: 'known', since: TODAY })).toBe('known')
  })
})
