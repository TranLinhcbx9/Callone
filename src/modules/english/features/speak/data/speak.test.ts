import { describe, expect, it } from 'vitest'
import { DEFAULT_SPEAK, MAX_AGAIN, readSpeak, withAgain, withDone } from '@/modules/english/features/speak/data/speak'

describe('readSpeak', () => {
  it.each([null, undefined, 1, 'x', []])('rác %j ra mặc định', (raw) => {
    expect(readSpeak(raw)).toEqual(DEFAULT_SPEAK)
  })

  it('hỏng trường nào bỏ trường đó, id lạ vẫn giữ', () => {
    expect(
      readSpeak({ done: { coffee: '2026-12-27', x: 'hôm qua', y: 3 }, again: ['a', 2, '', 'b', 'a'], stepwise: 'yes' }),
    ).toEqual({ done: { coffee: '2026-12-27' }, again: ['b', 'a'], stepwise: false, autoEnd: true, hearing: false })
    expect(readSpeak({ stepwise: true, autoEnd: false })).toMatchObject({ stepwise: true, autoEnd: false })
  })

  it('giữ tối đa 60 id mới nhất', () => {
    const again = Array.from({ length: 70 }, (_, index) => `id-${index}`)
    expect(readSpeak({ again }).again).toHaveLength(MAX_AGAIN)
    expect(readSpeak({ again }).again.at(-1)).toBe('id-69')
  })
})

describe('sửa dữ liệu', () => {
  it('không đổi thì trả cùng tham chiếu', () => {
    const data = withDone(DEFAULT_SPEAK, 'coffee', '2026-12-27')
    expect(withDone(data, 'coffee', '2026-12-27')).toBe(data)
    expect(withAgain(data, 'a', false)).toBe(data)
    const marked = withAgain(data, 'a', true)
    expect(withAgain(marked, 'a', true)).toBe(marked)
  })

  it('cần luyện thì xuống cuối, ổn rồi thì gỡ', () => {
    let data = withAgain(withAgain(DEFAULT_SPEAK, 'a', true), 'b', true)
    data = withAgain(data, 'a', true)
    expect(data.again).toEqual(['b', 'a'])
    expect(withAgain(data, 'b', false).again).toEqual(['a'])
  })
})
