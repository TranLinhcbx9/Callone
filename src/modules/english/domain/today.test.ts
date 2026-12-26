import { describe, expect, test } from 'vitest'
import { dueWords, freshWords, overview } from '@/modules/english/domain/today'
import { DEFAULT_SETTINGS, type ProgressMap, type Word } from '@/modules/english/domain/types'

const TODAY = '2026-12-27'

const word = (id: string, topicId = 't1'): Word => ({ id, en: id, vi: `nghĩa ${id}`, topicId })
const learning = (box: number, due: string, since = '2026-12-01') => ({ status: 'learning', box, due, since }) as const

const words = [word('a'), word('b'), word('c', 't2'), word('d', 't2'), word('own', 'mine')]

describe('từ đến hạn', () => {
  test('trễ nhất trước, cùng ngày thì mức thấp trước; bỏ từ chưa tới hạn và từ đã bỏ qua', () => {
    const progress: ProgressMap = {
      a: learning(3, TODAY),
      b: learning(1, TODAY),
      c: learning(5, '2026-12-20'),
      d: learning(2, '2026-12-28'),
      own: { status: 'known', since: TODAY },
      'đã-xóa': learning(1, '2026-12-01'),
    }
    expect(dueWords(words, progress, TODAY).map((w) => w.id)).toEqual(['c', 'b', 'a'])
  })
})

describe('từ mới', () => {
  test('từ tự thêm đứng trước, chủ đề tạm tắt bị bỏ, từ đã có tiến độ không còn mới', () => {
    const settings = { ...DEFAULT_SETTINGS, disabledTopics: ['t2'] }
    expect(freshWords(words, { a: learning(1, TODAY) }, settings).map((w) => w.id)).toEqual(['own', 'b'])
  })
})

describe('tổng quan trong ngày', () => {
  test('số từ mới còn lại trừ đi số đã lấy hôm nay', () => {
    const progress: ProgressMap = { a: learning(1, '2026-12-28', TODAY), b: learning(6, TODAY), c: learning(2, '2026-12-28') }
    const settings = { ...DEFAULT_SETTINGS, newPerDay: 5 as const }
    expect(overview(words, progress, settings, TODAY)).toEqual({ due: 1, fresh: 2, learned: 3, mastered: 1, dueTomorrow: 3 })
  })

  test('đã lấy đủ từ mới thì còn 0', () => {
    const many = Array.from({ length: 12 }, (_, i) => word(`w${i}`))
    const progress = Object.fromEntries(many.slice(0, 5).map((w) => [w.id, learning(1, '2026-12-28', TODAY)]))
    expect(overview(many, progress, DEFAULT_SETTINGS, TODAY).fresh).toBe(0)
  })
})
