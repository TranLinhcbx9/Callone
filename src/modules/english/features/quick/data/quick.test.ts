import { describe, expect, it } from 'vitest'
import {
  DEFAULT_QUICK,
  MAX_MISSED,
  quickSlice,
  readQuick,
  saveAnswer,
  saveBest,
  setTimer,
  withAnswer,
  withBest,
} from '@/modules/english/features/quick/data/quick'

describe('readQuick', () => {
  it('dữ liệu hỏng cho giá trị mặc định', () => {
    for (const raw of [null, undefined, 7, 'x', [], [1, 2], {}]) expect(readQuick(raw)).toEqual(DEFAULT_QUICK)
  })

  it('bỏ riêng từng trường hỏng', () => {
    expect(readQuick({ timer: false })).toEqual({ timer: false, best: 0, missed: [] })
    expect(readQuick({ timer: 'no', best: 7, missed: 'a' })).toEqual({ timer: true, best: 7, missed: [] })
  })

  it('best chỉ nhận số nguyên từ 0 đến 10', () => {
    for (const best of [-1, 11, 2.5, '8', Number.NaN]) expect(readQuick({ best }).best).toBe(0)
    expect(readQuick({ best: 10 }).best).toBe(10)
  })

  it('missed bỏ phần tử lạ, trùng thì giữ lần cuối, giữ 60 id mới nhất', () => {
    expect(readQuick({ missed: ['a', 3, '', 'b', 'a'] }).missed).toEqual(['b', 'a'])
    const many = Array.from({ length: 70 }, (_, index) => `id-${index}`)
    expect(readQuick({ missed: many }).missed).toEqual(many.slice(10))
  })
})

describe('withAnswer', () => {
  const data = { timer: true, best: 3, missed: ['a', 'unknown', 'b'] }

  it('đúng thì ra khỏi missed, id lạ ở lại', () => {
    expect(withAnswer(data, 'a', true).missed).toEqual(['unknown', 'b'])
  })

  it('sai thì xuống cuối', () => {
    expect(withAnswer(data, 'a', false).missed).toEqual(['unknown', 'b', 'a'])
    expect(withAnswer(data, 'c', false).missed).toEqual(['a', 'unknown', 'b', 'c'])
  })

  it('quá 60 thì bỏ cái cũ nhất', () => {
    const full = { ...data, missed: Array.from({ length: MAX_MISSED }, (_, index) => `id-${index}`) }
    const next = withAnswer(full, 'new', false).missed
    expect(next).toHaveLength(MAX_MISSED)
    expect(next[0]).toBe('id-1')
    expect(next.at(-1)).toBe('new')
  })

  it('không đổi thì trả cùng tham chiếu', () => {
    expect(withAnswer(data, 'z', true)).toBe(data)
    expect(withAnswer(data, 'b', false)).toBe(data)
  })
})

describe('withBest', () => {
  it('kỷ lục không bao giờ tụt', () => {
    const data = { ...DEFAULT_QUICK, best: 6 }
    expect(withBest(data, 4)).toBe(data)
    expect(withBest(data, 6)).toBe(data)
    expect(withBest(data, 9).best).toBe(9)
  })
})

describe('ghi vào máy', () => {
  it('công tắc, câu sai và kỷ lục được giữ trong quickSlice', () => {
    setTimer(false)
    saveAnswer('a', false)
    saveBest(7)
    saveBest(3)
    expect(quickSlice.get()).toEqual({ timer: false, best: 7, missed: ['a'] })
    saveAnswer('a', true)
    expect(quickSlice.get().missed).toEqual([])
  })
})
