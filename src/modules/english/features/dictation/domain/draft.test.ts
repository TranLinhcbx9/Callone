import { describe, expect, it } from 'vitest'
import {
  checkLine,
  checkPassage,
  fits,
  giveUpLine,
  isBlank,
  newDraft,
  nextLine,
  openLines,
  revealOpen,
  setLineText,
  setPassage,
  summarize,
  type Draft,
} from '@/modules/english/features/dictation/domain/draft'

const EN = ['You owe me lunch.', 'We need two tickets.', 'Where is my plant?', 'It is late.']
const NAMES = ['Nora', 'Sam']

/** Chép từng câu; null là "Không nghe ra". */
function lineRun(texts: (string | null)[]): Draft {
  return texts.reduce<Draft>((draft, text, i) => {
    const at = i === 0 ? draft : nextLine(draft)
    return text === null ? giveUpLine(at, i) : checkLine(setLineText(at, i, text), i)
  }, newDraft(1, 'line', EN.length))
}

describe('hình dạng', () => {
  it('nháy mới là trống và khớp cảnh', () => {
    for (const mode of ['whole', 'line'] as const) {
      const draft = newDraft(1, mode, 4)
      expect(isBlank(draft)).toBe(true)
      expect(fits(draft, 1, 4)).toBe(true)
      expect(fits(draft, 2, 4)).toBe(false)
    }
    expect(isBlank(setPassage(newDraft(1, 'whole', 4), 'a'))).toBe(false)
    expect(isBlank(setPassage(newDraft(1, 'whole', 4), '  '))).toBe(true)
  })

  it('fits bắt nháp sai hình', () => {
    const line = newDraft(1, 'line', 4)
    expect(fits(line, 1, 5)).toBe(false)
    expect(fits({ ...line, line: 4 }, 1, 4)).toBe(false)
    expect(fits({ ...line, revealed: [9] }, 1, 4)).toBe(false)
    expect(fits({ ...line, line: 2, first: ['a'] }, 1, 4)).toBe(false)
    const whole = checkPassage(setPassage(newDraft(1, 'whole', 4), 'you owe me'), EN, NAMES)
    expect(fits(whole, 1, 4)).toBe(true)
    expect(fits({ ...whole, lines: [] }, 1, 4)).toBe(false)
    expect(fits({ ...whole, line: 1 }, 1, 4)).toBe(false)
  })

  it('lần chấm đầu chỉ ghi một lần', () => {
    const whole = checkPassage(setPassage(newDraft(1, 'whole', 4), 'you owe me lunch'), EN, NAMES)
    expect(checkPassage(setPassage(whole, 'khác'), EN, NAMES).first).toEqual(['you owe me lunch'])
    expect(whole.lines).toEqual(['you owe me lunch', '', '', ''])
    const line = checkLine(setLineText(newDraft(1, 'line', 4), 0, 'you'), 0)
    expect(checkLine(setLineText(line, 0, 'you owe'), 0).first).toEqual(['you'])
  })

  it('không nghe ra trước và sau lần chấm', () => {
    expect(giveUpLine(newDraft(1, 'line', 4), 0)).toMatchObject({ first: [''], revealed: [0] })
    const checked = checkLine(setLineText(newDraft(1, 'line', 4), 0, 'you'), 0)
    expect(giveUpLine(checked, 0)).toMatchObject({ first: ['you'], revealed: [0] })
    expect(revealOpen(checked, [2, 0, 2]).revealed).toEqual([0, 2])
  })
})

describe('tổng kết', () => {
  it('câu còn mở, và điểm tăng sau khi sửa', () => {
    let draft = checkPassage(setPassage(newDraft(1, 'whole', 4), `${EN[0]} we need to tickets ${EN[2]}`), EN, NAMES)
    expect(openLines(draft, EN, NAMES)).toEqual([1, 3])
    const before = summarize(draft, EN, NAMES)
    expect(before.unfinished).toEqual([1, 3])
    expect(before.studyDay).toBe(false)
    draft = revealOpen(setLineText(draft, 1, EN[1]!), [3])
    const after = summarize(draft, EN, NAMES)
    expect(after.firstPercent).toBe(before.firstPercent)
    expect(after.finalPercent).toBeGreaterThan(after.firstPercent!)
    expect(after.unfinished).toEqual([3])
    expect(after.studyDay).toBe(true)
  })

  it('cả đoạn: ngày học cần ít nhất nửa số từ', () => {
    const run = (passage: string) =>
      summarize(revealOpen(checkPassage(setPassage(newDraft(1, 'whole', 4), passage), EN, NAMES), [0, 1, 2, 3]), EN, NAMES)
    // Cảnh có 15 từ.
    expect(run('a b c d e f g h').studyDay).toBe(true)
    expect(run('a b c d e f g').studyDay).toBe(false)
  })

  it('từng câu: ngày học cần chấm ít nhất nửa số câu', () => {
    expect(summarize(lineRun([EN[0]!, EN[1]!, null, null]), EN, NAMES).studyDay).toBe(true)
    expect(summarize(lineRun([EN[0]!, null, null, null]), EN, NAMES).studyDay).toBe(false)
  })

  it('xem đáp án khi chưa chấm: không điểm, không ngày học', () => {
    const none = { firstPercent: null, finalPercent: null, checkedAny: false, studyDay: false }
    expect(summarize(revealOpen(setPassage(newDraft(1, 'whole', 4), EN.join(' ')), [0, 1, 2, 3]), EN, NAMES)).toMatchObject(none)
    expect(summarize(lineRun([null, null, null, null]), EN, NAMES)).toMatchObject(none)
  })
})
