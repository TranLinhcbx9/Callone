import { describe, expect, it } from 'vitest'
import { dictationSlice, finishScene, readDictation, saveDraft, saveMode, withDone, withDraft } from '@/modules/english/features/dictation/data/dictation'
import {
  checkLine,
  checkPassage,
  fits,
  giveUpLine,
  newDraft,
  nextLine,
  setLineText,
  setPassage,
  type Draft,
} from '@/modules/english/features/dictation/domain/draft'

const EMPTY = { mode: 'whole', drafts: {}, done: {} }
const draft = newDraft(1, 'line', 2)

describe('readDictation', () => {
  it.each([null, undefined, 3, 'x', [], { drafts: 5, done: [] }, { mode: 'x' }])('rác %j', (raw) => {
    expect(readDictation(raw)).toEqual(EMPTY)
  })

  it('bỏ riêng phần hỏng, giữ id lạ', () => {
    const data = readDictation({
      mode: 'line',
      drafts: { lạ: draft, a: null, b: { ...draft, lines: [1] }, c: { ...draft, mode: 'x' }, d: { ...draft, revealed: [-1] }, e: { ...draft, line: 0.5 } },
      done: {
        lạ: { date: '2026-12-27', best: 0 },
        a: { date: '2026-13-01', best: 5 },
        b: { date: '2026-12-27', best: 101 },
        c: { date: '2026-12-27', best: 4.5 },
        d: 'x',
      },
    })
    expect(data).toEqual({ mode: 'line', drafts: { lạ: draft }, done: { lạ: { date: '2026-12-27', best: 0 } } })
  })
})

describe('ghi', () => {
  it('best không giảm, ngày lấy ngày muộn nhất, không đổi thì cùng tham chiếu', () => {
    const data = withDone(readDictation(null), 'plant', 80, '2026-12-27')
    expect(withDone(data, 'plant', 50, '2026-12-27')).toBe(data)
    expect(withDone(data, 'plant', 50, '2026-12-20')).toBe(data)
    expect(withDone(data, 'plant', 90, '2026-12-28').done.plant).toEqual({ best: 90, date: '2026-12-28' })
    expect(withDraft(data, 'plant', null)).toBe(data)
    const drafted = withDraft(data, 'plant', draft)
    expect(withDraft(drafted, 'plant', draft)).toBe(drafted)
    expect(withDraft(drafted, 'plant', null).drafts).toEqual({})
  })

  it('finishScene xóa nháp; percent null thì không ghi điểm; phần khác giữ nguyên', () => {
    saveMode('line')
    saveDraft('plant', draft)
    saveDraft('other', draft)
    finishScene('plant', null, '2026-12-27')
    expect(dictationSlice.get()).toEqual({ mode: 'line', drafts: { other: draft }, done: {} })
    finishScene('other', 70, '2026-12-27')
    expect(dictationSlice.get()).toEqual({ mode: 'line', drafts: {}, done: { other: { best: 70, date: '2026-12-27' } } })
  })
})

describe('nháp sau khi tải lại trang', () => {
  const en = ['You owe me lunch.', 'We need two tickets.', 'It is late.']
  /** Ghi ra chữ rồi đọc lại, như qua localStorage. */
  const reload = (value: Draft) => readDictation(JSON.parse(JSON.stringify({ drafts: { a: value } }))).drafts.a

  it('mọi trạng thái màn bài học tạo ra đều đọc lại được và còn khớp cảnh', () => {
    const typed = setLineText(newDraft(1, 'line', 3), 0, 'you')
    const checked = checkLine(typed, 0)
    const second = nextLine(checked)
    const skipped = giveUpLine(second, 1)
    const last = nextLine(skipped)
    const whole = setPassage(newDraft(1, 'whole', 3), 'you owe me lunch\nit is late')
    const states = [typed, checked, second, skipped, last, giveUpLine(last, 2), whole, checkPassage(whole, en, [])]
    for (const state of states) {
      const back = reload(state)
      expect(back).toEqual(state)
      expect(fits(back!, 1, 3)).toBe(true)
    }
  })
})
