import { describe, expect, it } from 'vitest'
import { GIVE_UP, gradeDictation, gradePair, next, record, START } from '@/modules/english/features/listen/domain/play'
import type { DictationQuestion, PairQuestion } from '@/modules/english/features/listen/domain/types'

const pair: PairQuestion = {
  kind: 'pair',
  id: 'pair/x',
  pair: { id: 'pair/x', a: { en: 'A.', vi: 'a' }, b: { en: 'B.', vi: 'b' }, note: 'n' },
  played: 'b',
  order: ['a', 'b'],
}

const dictation: DictationQuestion = {
  kind: 'dictation',
  id: 'shop/1/them',
  en: 'Sit down, please.',
  vi: 'Mời ngồi.',
  tiles: ['down', 'sit', 'please', 'apple'].map((text, i) => ({ key: `t${i}`, text })),
}

describe('chấm', () => {
  it('cặp: đúng khi chọn câu đã đọc', () => {
    expect(gradePair(pair, 'b')).toEqual({ correct: true, gaveUp: false, side: 'b' })
    expect(gradePair(pair, 'a').correct).toBe(false)
  })

  it('ghép: đúng thứ tự mới đúng, key lạ bỏ qua', () => {
    expect(gradeDictation(dictation, ['t1', 't0', 't2']).correct).toBe(true)
    expect(gradeDictation(dictation, ['t0', 't1', 't2']).correct).toBe(false)
    expect(gradeDictation(dictation, ['t1', 't0', 't2', 't3']).correct).toBe(false)
    expect(gradeDictation(dictation, ['zz']).correct).toBe(false)
  })
})

describe('đi trong lượt', () => {
  it('mỗi câu chỉ chấm một lần', () => {
    const once = record(START, GIVE_UP)
    expect(once).toEqual({ index: 0, answer: GIVE_UP, marks: [false] })
    expect(record(once, gradePair(pair, 'b'))).toBe(once)
  })

  it('chỉ đi tiếp sau khi đã trả lời', () => {
    expect(next(START)).toBe(START)
    expect(next(record(START, gradePair(pair, 'b')))).toEqual({ index: 1, answer: null, marks: [true] })
  })
})
