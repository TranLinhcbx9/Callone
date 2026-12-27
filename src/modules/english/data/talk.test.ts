import { describe, expect, it } from 'vitest'
import { readTalk, saveTalk, talkSlice } from '@/modules/english/data/talk'

describe('kết quả hội thoại', () => {
  it('bỏ phần hỏng, giữ phần lành', () => {
    const good = { done: '2026-12-27', best: 4, total: 6 }
    expect(
      readTalk({
        coffee: { ...good, extra: 1 },
        a: { ...good, done: 'mai' },
        b: { ...good, best: -1 },
        c: { ...good, total: 0 },
        d: { ...good, best: 1.5 },
        e: null,
      }),
    ).toEqual({ coffee: good })
    for (const raw of [null, undefined, 'x', 3, [good]]) expect(readTalk(raw)).toEqual({})
  })

  it('giữ số đúng cao nhất, ngày và số lượt theo lần mới', () => {
    saveTalk('coffee', 5, 6, '2026-12-26')
    saveTalk('coffee', 3, 5, '2026-12-27')
    saveTalk('meeting', 2, 5, '2026-12-27')
    expect(talkSlice.get()).toEqual({
      coffee: { done: '2026-12-27', best: 5, total: 5 },
      meeting: { done: '2026-12-27', best: 2, total: 5 },
    })
  })
})
