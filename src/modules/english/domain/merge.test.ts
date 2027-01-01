import { describe, expect, it } from 'vitest'
import { mergeKey, sameJson } from '@/modules/english/domain/merge'

const learn = (box: number) => ({ status: 'learning', box, due: '2027-01-02', since: '2027-01-01' })

describe('sameJson', () => {
  it('không phụ thuộc thứ tự trường, có phụ thuộc thứ tự mảng', () => {
    expect(sameJson({ a: 1, b: [1, { c: 2, d: 3 }] }, { b: [1, { d: 3, c: 2 }], a: 1 })).toBe(true)
    expect(sameJson([1, 2], [2, 1])).toBe(false)
    expect(sameJson({ a: 1 }, { a: 1, b: 2 })).toBe(false)
  })
})

describe('mergeKey', () => {
  it('thiếu một bên thì lấy bên kia, kể cả khi có bản gốc', () => {
    expect(mergeKey('days', ['a'], undefined, ['a'])).toEqual(['a'])
    expect(mergeKey('days', ['a'], ['a'], undefined)).toEqual(['a'])
    expect(mergeKey('progress', undefined, 'hỏng', { x: learn(1) })).toEqual({ x: learn(1) })
    expect(mergeKey('progress', undefined, undefined, undefined)).toBeUndefined()
  })

  it.each(['progress', 'phrases', 'talk'] as const)('%s gộp theo từng id', (key) => {
    const base = { same: learn(1), mine: learn(1), theirs: learn(1), both: learn(1) }
    const local = { same: learn(1), mine: learn(2), theirs: learn(1), both: learn(3), newLocal: learn(1) }
    const remote = { same: learn(1), mine: learn(1), theirs: learn(4), both: learn(5), newRemote: learn(1) }
    expect(mergeKey(key, base, local, remote)).toEqual({
      same: learn(1),
      mine: learn(2),
      theirs: learn(4),
      both: learn(3),
      newLocal: learn(1),
      newRemote: learn(1),
    })
  })

  it('không có bản gốc thì lấy hợp, trùng thì lấy máy', () => {
    expect(mergeKey('progress', undefined, { a: learn(2), b: learn(1) }, { a: learn(5), c: learn(1) })).toEqual({
      a: learn(2),
      b: learn(1),
      c: learn(1),
    })
    expect(mergeKey('days', undefined, ['2027-01-02'], ['2027-01-01'])).toEqual(['2027-01-01', '2027-01-02'])
  })

  it('xóa ở một bên thì mất, trừ khi bên xóa là server còn máy đã sửa', () => {
    const base = { a: learn(1), b: learn(1), c: learn(1) }
    expect(mergeKey('progress', base, { b: learn(1), c: learn(2) }, { a: learn(1) })).toEqual({ c: learn(2) })
    expect(mergeKey('days', ['1', '2', '3'], ['1', '2', '4'], ['2', '3', '5'])).toEqual(['2', '4', '5'])
  })

  it('words gộp theo từng id và giữ thứ tự thêm', () => {
    const w = (id: string, vi = id) => ({ id, en: id, vi })
    expect(mergeKey('words', [w('a'), w('b')], [w('a', 'sửa'), w('c')], [w('a'), w('b'), w('d')])).toEqual([
      w('a', 'sửa'),
      w('d'),
      w('c'),
    ])
    expect(mergeKey('words', undefined, [w('a', 'máy')], [w('a'), w('b')])).toEqual([w('a', 'máy'), w('b')])
  })

  it('settings gộp từng trường, disabledTopics là tập', () => {
    const base = { newPerDay: 5, autoSpeak: true, disabledTopics: ['x'] }
    const local = { newPerDay: 10, autoSpeak: true, disabledTopics: ['x', 'y'] }
    const remote = { newPerDay: 15, autoSpeak: false, disabledTopics: ['z'] }
    expect(mergeKey('settings', base, local, remote)).toEqual({
      newPerDay: 10,
      autoSpeak: false,
      disabledTopics: ['z', 'y'],
    })
  })

  it('listen và quick: missed là tập, trường khác gộp riêng', () => {
    expect(mergeKey('listen', { missed: ['a'] }, { missed: ['b'] }, { missed: ['a', 'c'] })).toEqual({ missed: ['c', 'b'] })
    expect(
      mergeKey(
        'quick',
        { timer: true, best: 3, missed: [] },
        { timer: false, best: 3, missed: ['a'] },
        { timer: true, best: 7, missed: ['b'] },
      ),
    ).toEqual({ timer: false, best: 7, missed: ['b', 'a'] })
  })

  it('danh sách chỉ đổi ở một bên thì giữ đúng thứ tự bên đó', () => {
    expect(mergeKey('listen', { missed: ['a', 'b'] }, { missed: ['b', 'a'] }, { missed: ['a', 'b'] })).toEqual({
      missed: ['b', 'a'],
    })
  })

  it('speak: done từng id, again là tập, cờ từng trường', () => {
    const base = { done: {}, again: ['a'], stepwise: false, autoEnd: true, hearing: false }
    const local = { done: { x: '1' }, again: [], stepwise: true, autoEnd: true, hearing: false }
    const remote = { done: { y: '2' }, again: ['a', 'b'], stepwise: false, autoEnd: false, hearing: false }
    expect(mergeKey('speak', base, local, remote)).toEqual({
      done: { x: '1', y: '2' },
      again: ['b'],
      stepwise: true,
      autoEnd: false,
      hearing: false,
    })
  })

  it('dictation: mode, drafts từng id, done từng id', () => {
    const base = { mode: 'whole', drafts: { a: 1 }, done: {} }
    const local = { mode: 'whole', drafts: {}, done: { s1: 1 } }
    const remote = { mode: 'line', drafts: { a: 1, b: 2 }, done: { s2: 2 } }
    expect(mergeKey('dictation', base, local, remote)).toEqual({ mode: 'line', drafts: { b: 2 }, done: { s1: 1, s2: 2 } })
  })

  it('giữ trường lạ do bản app mới hơn ghi', () => {
    expect(mergeKey('quick', undefined, { best: 1 }, { best: 2, future: 'x' })).toEqual({ best: 1, future: 'x' })
  })
})
