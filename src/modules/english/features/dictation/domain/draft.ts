/** Bản nháp của một cảnh (thiết kế bản 3, mục 5.6): chỉ lưu chữ thô, dấu chấm tính lại mỗi lần. */
import { grade, gradeEach, isFull, sumGrades, typedByLine, wordCount } from '@/modules/english/features/dictation/domain/align'

export type Mode = 'whole' | 'line'

export interface Draft {
  rev: number
  mode: Mode
  /** 'whole', trước lần chấm đầu: chữ đang gõ. */
  passage: string
  /** Chữ ở lần chấm đầu. 'whole': đúng một phần tử, cả đoạn. 'line': theo câu, '' là không nghe ra. Rỗng: chưa chấm. */
  first: readonly string[]
  /** Chữ hiện tại của từng câu. Ở 'whole' chỉ có sau lần chấm đầu. */
  lines: readonly string[]
  /** 'line': câu đang chép. 'whole': luôn 0. */
  line: number
  /** Các câu đã xem đáp án. */
  revealed: readonly number[]
}

export function newDraft(rev: number, mode: Mode, lineCount: number): Draft {
  const lines = mode === 'line' ? Array<string>(lineCount).fill('') : []
  return { rev, mode, passage: '', first: [], lines, line: 0, revealed: [] }
}

/** Chưa có gì đáng giữ. */
export function isBlank(draft: Draft): boolean {
  return (
    !draft.passage.trim() &&
    draft.first.length === 0 &&
    draft.lines.every((text) => !text.trim()) &&
    draft.revealed.length === 0 &&
    draft.line === 0
  )
}

/** Nháp còn khớp với cảnh hiện tại không. */
export function fits(draft: Draft, rev: number, lineCount: number): boolean {
  const inRange = (index: number) => Number.isInteger(index) && index >= 0 && index < lineCount
  if (draft.rev !== rev || !draft.revealed.every(inRange)) return false
  if (draft.mode === 'whole') {
    if (draft.line !== 0) return false
    return draft.first.length === 0 ? draft.lines.length === 0 : draft.first.length === 1 && draft.lines.length === lineCount
  }
  return (
    draft.lines.length === lineCount &&
    inRange(draft.line) &&
    (draft.first.length === draft.line || draft.first.length === draft.line + 1)
  )
}

export function setPassage(draft: Draft, passage: string): Draft {
  return { ...draft, passage }
}

export function setLineText(draft: Draft, index: number, text: string): Draft {
  return { ...draft, lines: draft.lines.map((old, i) => (i === index ? text : old)) }
}

/** Lần chấm đầu của cả đoạn: ghi lại đoạn đã gõ rồi chia về từng câu. */
export function checkPassage(draft: Draft, en: readonly string[], names: readonly string[]): Draft {
  if (draft.first.length > 0) return draft
  const lines = typedByLine(grade(en, draft.passage, names), en.length)
  return { ...draft, first: [draft.passage], lines }
}

/** Từng câu: chỉ lần chấm đầu của câu được ghi vào `first`. */
export function checkLine(draft: Draft, index: number): Draft {
  if (draft.first.length !== index) return draft
  return { ...draft, first: [...draft.first, draft.lines[index] ?? ''] }
}

export function revealOpen(draft: Draft, open: readonly number[]): Draft {
  return { ...draft, revealed: [...new Set([...draft.revealed, ...open])].sort((a, b) => a - b) }
}

/** "Không nghe ra": chưa chấm lần nào thì câu này 0 điểm. */
export function giveUpLine(draft: Draft, index: number): Draft {
  const first = draft.first.length === index ? [...draft.first, ''] : draft.first
  return revealOpen({ ...draft, first }, [index])
}

export function nextLine(draft: Draft): Draft {
  return { ...draft, line: draft.line + 1 }
}

const isLineFull = (sentence: string, typed: string | undefined, names: readonly string[]) =>
  isFull(grade([sentence], typed ?? '', names))

/** Câu chưa trọn và chưa xem đáp án. */
export function openLines(draft: Draft, en: readonly string[], names: readonly string[]): number[] {
  return en.flatMap((sentence, i) => (draft.revealed.includes(i) || isLineFull(sentence, draft.lines[i], names) ? [] : [i]))
}

export interface Summary {
  checkedAny: boolean
  studyDay: boolean
  firstPercent: number | null
  finalPercent: number | null
  /** Câu mà chữ của chính người học chưa trọn, kể cả câu đã xem đáp án. */
  unfinished: number[]
}

export function summarize(draft: Draft, en: readonly string[], names: readonly string[]): Summary {
  const whole = draft.mode === 'whole'
  const typedLines = draft.first.filter((text) => text.trim()).length
  const checkedAny = typedLines > 0
  const firstPercent = !checkedAny
    ? null
    : whole
      ? grade(en, draft.first[0]!, names).percent
      : sumGrades(gradeEach(en, draft.first, names)).percent
  const enough = whole ? wordCount(draft.first[0] ?? '') * 2 >= wordCount(en.join(' ')) : typedLines * 2 >= en.length
  return {
    checkedAny,
    studyDay: checkedAny && enough && openLines(draft, en, names).length === 0,
    firstPercent,
    finalPercent: checkedAny ? sumGrades(gradeEach(en, draft.lines, names)).percent : null,
    unfinished: en.flatMap((sentence, i) => (isLineFull(sentence, draft.lines[i], names) ? [] : [i])),
  }
}
