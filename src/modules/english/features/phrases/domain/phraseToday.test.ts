import { describe, expect, it } from 'vitest'
import type { Phrase } from '@/modules/english/content/types'
import type { LearningProgress, ProgressMap } from '@/modules/english/domain/types'
import {
  duePhrases,
  freshPhrases,
  learnedCount,
  newTakenToday,
  orderedPhrases,
  phraseOverview,
} from '@/modules/english/features/phrases/domain/phraseToday'

const TODAY = '2026-12-27'

const phrase = (id: string): Phrase => ({ id, en: `say ${id} now`, vi: id, cue: id })
const phrases = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => phrase(`${prefix}/${i}`))
const learning = (patch: Partial<LearningProgress> = {}): LearningProgress => ({
  status: 'learning',
  box: 1,
  due: '2026-12-28',
  since: '2026-12-01',
  ...patch,
})
const ids = (list: readonly Phrase[]) => list.map((item) => item.id)

describe('hạn mức câu mới', () => {
  const all = phrases('core', 12)

  it.each([
    [0, 5],
    [3, 2],
    [5, 0],
    [7, 0],
  ])('đã lấy %i câu hôm nay thì còn %i', (taken, fresh) => {
    const progress: ProgressMap = Object.fromEntries(
      all.slice(0, taken).map((item) => [item.id, learning({ since: TODAY })]),
    )
    expect(phraseOverview(all, progress, TODAY).fresh).toBe(fresh)
  })

  it('không đếm id lạ', () => {
    const progress = { 'ghost/one': learning({ since: TODAY }) }
    expect(newTakenToday(all, progress, TODAY)).toBe(0)
    expect(phraseOverview(all, progress, TODAY).fresh).toBe(5)
  })

  it('không vượt số câu còn lại', () => {
    const progress: ProgressMap = Object.fromEntries(all.slice(0, 10).map((item) => [item.id, learning()]))
    expect(phraseOverview(all, progress, TODAY)).toMatchObject({ fresh: 2, left: 2 })
  })
})

describe('thứ tự câu mới', () => {
  const situations = [
    { id: 'first', phrases: phrases('first', 2) },
    { id: 'second', phrases: phrases('second', 2) },
  ]
  const core = phrases('core', 2)

  it('chưa xong bài nào: gói cứu cánh trước', () => {
    expect(ids(orderedPhrases({ situations, core, talk: {} }))).toEqual([
      'core/0', 'core/1', 'first/0', 'first/1', 'second/0', 'second/1',
    ])
  })

  it('câu của bài đã xong đứng đầu', () => {
    const talk = { second: { done: TODAY, best: 5, total: 6 } }
    expect(ids(orderedPhrases({ situations, core, talk }))).toEqual([
      'second/0', 'second/1', 'core/0', 'core/1', 'first/0', 'first/1',
    ])
  })
})

describe('câu đến hạn', () => {
  const all = phrases('core', 20)

  it('trễ nhất trước, cùng ngày thì mức thấp trước', () => {
    const progress = {
      'core/0': learning({ due: TODAY, box: 3 }),
      'core/1': learning({ due: '2026-12-20', box: 5 }),
      'core/2': learning({ due: TODAY, box: 1 }),
      'core/3': learning({ due: '2026-12-28' }),
    }
    expect(ids(duePhrases(all, progress, TODAY))).toEqual(['core/1', 'core/2', 'core/0'])
    expect(phraseOverview(all, progress, TODAY).dueTomorrow).toBe(4)
  })

  it('đếm đủ, không cắt ở 15', () => {
    const progress: ProgressMap = Object.fromEntries(all.map((item) => [item.id, learning({ due: TODAY })]))
    expect(phraseOverview(all, progress, TODAY).due).toBe(20)
  })

  it('known không đến hạn, không mới, không tính là đã học', () => {
    const progress: ProgressMap = { 'core/0': { status: 'known', since: TODAY } }
    expect(duePhrases(all, progress, TODAY)).toEqual([])
    expect(ids(freshPhrases(all, progress))).not.toContain('core/0')
    expect(learnedCount(all, progress)).toBe(0)
  })
})
