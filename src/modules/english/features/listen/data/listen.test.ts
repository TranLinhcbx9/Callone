import { describe, expect, it } from 'vitest'
import { MAX_MISSED, readListen, withAnswer } from '@/modules/english/features/listen/data/listen'

const many = Array.from({ length: 70 }, (_, i) => `pair/p${i}`)

describe('readListen', () => {
  it.each([null, 5, 'x', [], {}, { missed: 'pair/a' }])('dữ liệu hỏng %j thì rỗng', (raw) => {
    expect(readListen(raw)).toEqual({ missed: [] })
  })

  it('bỏ phần tử hỏng, giữ lần cuối khi trùng, giữ id lạ', () => {
    expect(readListen({ missed: ['a', 1, '', 'b', null, 'a'] })).toEqual({ missed: ['b', 'a'] })
  })

  it('giữ 60 id mới nhất', () => {
    expect(readListen({ missed: many }).missed).toEqual(many.slice(-MAX_MISSED))
  })
})

describe('withAnswer', () => {
  const data = { missed: ['a', 'b'] }

  it('sai thì xuống cuối, đúng thì ra', () => {
    expect(withAnswer(data, 'c', false).missed).toEqual(['a', 'b', 'c'])
    expect(withAnswer(data, 'a', false).missed).toEqual(['b', 'a'])
    expect(withAnswer(data, 'a', true).missed).toEqual(['b'])
  })

  it('không đổi thì trả đúng tham chiếu cũ', () => {
    expect(withAnswer(data, 'z', true)).toBe(data)
    expect(withAnswer(data, 'b', false)).toBe(data)
  })

  it('không quá 60', () => {
    const full = readListen({ missed: many })
    const next = withAnswer(full, 'new', false).missed
    expect(next).toHaveLength(MAX_MISSED)
    expect(next.at(-1)).toBe('new')
  })
})
