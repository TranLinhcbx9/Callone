/** Tìm trong kho và kiểm từ người dùng tự thêm. */
import { foldText, meaningsOverlap } from '@/modules/english/domain/answer'
import { OWN_TOPIC_ID, type Word } from '@/modules/english/domain/types'

export const WORD_LIMITS = { en: 60, vi: 100, example: 200 } as const

export interface OwnWordInput {
  en: string
  vi: string
  example?: string
  exampleVi?: string
}

export type OwnWordErrors = Partial<Record<keyof OwnWordInput, string>>

/** Tìm theo tiếng Anh hoặc nghĩa, không cần dấu. Từ tiếng Anh bắt đầu bằng chữ đã gõ đứng trước. */
export function searchWords(words: readonly Word[], query: string): Word[] {
  const needle = foldText(query)
  if (needle === '') return []
  const starts = (word: Word) => foldText(word.en).startsWith(needle)
  return words
    .filter((word) => foldText(word.en).includes(needle) || foldText(word.vi).includes(needle))
    .sort((a, b) => Number(starts(b)) - Number(starts(a)))
}

/** Trả object rỗng khi hợp lệ. editingId: từ đang sửa, không tính là trùng với chính nó. */
export function checkOwnWord(input: OwnWordInput, words: readonly Word[], editingId?: string): OwnWordErrors {
  const en = input.en.trim()
  const vi = input.vi.trim()
  const errors: OwnWordErrors = {}
  if (!en) errors.en = 'Nhập từ tiếng Anh.'
  else if (en.length > WORD_LIMITS.en) errors.en = `Từ dài tối đa ${WORD_LIMITS.en} ký tự.`
  if (!vi) errors.vi = 'Nhập nghĩa tiếng Việt.'
  else if (vi.length > WORD_LIMITS.vi) errors.vi = `Nghĩa dài tối đa ${WORD_LIMITS.vi} ký tự.`
  if ((input.example?.trim().length ?? 0) > WORD_LIMITS.example) errors.example = `Câu dài tối đa ${WORD_LIMITS.example} ký tự.`
  if ((input.exampleVi?.trim().length ?? 0) > WORD_LIMITS.example) errors.exampleVi = `Câu dài tối đa ${WORD_LIMITS.example} ký tự.`

  const duplicate = words.some(
    (word) => word.id !== editingId && word.en.toLowerCase() === en.toLowerCase() && meaningsOverlap(word.vi, vi),
  )
  if (!errors.en && !errors.vi && duplicate) errors.en = 'Từ này đã có trong kho với nghĩa đó.'
  return errors
}

export function toOwnWord(input: OwnWordInput, id: string): Word {
  const example = input.example?.trim()
  const exampleVi = input.exampleVi?.trim()
  return {
    id,
    en: input.en.trim(),
    vi: input.vi.trim(),
    ...(example ? { example } : {}),
    ...(exampleVi ? { exampleVi } : {}),
    topicId: OWN_TOPIC_ID,
  }
}
