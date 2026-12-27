/** Kiểm nội dung soạn tay. Mảng rỗng là đạt; chuỗi trả về để đọc trong lỗi test. */
import type { Phrase, ReplySet } from '@/modules/english/content/types'
import { normalizeSentence, wordsOf } from '@/modules/english/domain/tiles'

const MAX_ENGLISH = 80
const EMOJI = /\p{Extended_Pictographic}/u

function problemsOfText(text: string): string[] {
  const problems: string[] = []
  if (!text.trim()) problems.push('để trống')
  else if (text !== text.trim() || /\s{2}/.test(text)) problems.push(`thừa khoảng trắng: ${text}`)
  return problems
}

export function problemsOfEnglish(en: string, maxLength: number = MAX_ENGLISH): string[] {
  const problems = problemsOfText(en)
  if (en.length > maxLength) problems.push(`dài quá ${maxLength} ký tự: ${en}`)
  if (/\d/.test(en)) problems.push(`số phải viết bằng chữ: ${en}`)
  if (/[‘’“”]/.test(en)) problems.push(`phải dùng nháy thẳng: ${en}`)
  // Chỉ nhận ASCII in được: chặn chữ Việt, emoji và ký tự lạ máy đọc hay đọc sai.
  if (/[^\x20-\x7E‘’“”]/.test(en)) problems.push(`có ký tự ngoài tiếng Anh: ${en}`)
  return problems
}

export function problemsOfVietnamese(vi: string): string[] {
  const problems = problemsOfText(vi)
  if (EMOJI.test(vi)) problems.push(`có emoji: ${vi}`)
  return problems
}

export function problemsOfReply(set: ReplySet, maxLength: number = MAX_ENGLISH): string[] {
  const english = [set.reply.en, ...set.wrong.map((wrong) => wrong.en)]
  const problems = [
    ...english.flatMap((en) => problemsOfEnglish(en, maxLength)),
    ...[set.reply.vi, ...set.wrong.map((wrong) => wrong.why)].flatMap(problemsOfVietnamese),
  ]
  if (new Set(english.map(normalizeSentence)).size !== english.length) {
    problems.push(`lựa chọn trùng nhau: ${english.join(' | ')}`)
  }
  return problems
}

const PHRASE_ID = /^[a-z0-9]+(-[a-z0-9]+)*\/[a-z0-9]+(-[a-z0-9]+)*$/

const bag = (en: string) => wordsOf(en).map((word) => word.toLowerCase()).sort().join(' ')

export function problemsOfPhrase(phrase: Phrase): string[] {
  const problems = [
    ...problemsOfEnglish(phrase.en),
    ...problemsOfVietnamese(phrase.vi),
    ...problemsOfVietnamese(phrase.cue),
    ...(phrase.note === undefined ? [] : problemsOfVietnamese(phrase.note)),
    ...(phrase.alt ?? []).flatMap((alt) => problemsOfEnglish(alt)),
  ]
  if (!PHRASE_ID.test(phrase.id)) problems.push(`id sai dạng: ${phrase.id}`)
  const length = wordsOf(phrase.en).length
  if (length < 3 || length > 10) problems.push(`mẫu câu phải có 3 đến 10 từ: ${phrase.en}`)
  for (const order of phrase.orders ?? []) {
    problems.push(...problemsOfEnglish(order))
    if (bag(order) !== bag(phrase.en)) problems.push(`orders phải dùng đúng các từ của en: ${order}`)
  }
  return problems
}

/** Các cặp id trùng cả cue lẫn vi sau khi thường hóa. */
export function duplicatePrompts(phrases: readonly Phrase[]): [string, string][] {
  const first = new Map<string, string>()
  const pairs: [string, string][] = []
  for (const { id, cue, vi } of phrases) {
    const prompt = `${normalizeSentence(cue)}\n${normalizeSentence(vi)}`
    const earlier = first.get(prompt)
    if (earlier === undefined) first.set(prompt, id)
    else pairs.push([earlier, id])
  }
  return pairs
}

/** Id đã phát hành mà nay không còn. */
export function missingIds(released: readonly string[], current: readonly string[]): string[] {
  const present = new Set(current)
  return released.filter((id) => !present.has(id))
}

/** Tỉ lệ câu mà đáp án đúng dài hơn hẳn cả hai câu sai: cao quá thì người học cứ chọn câu dài nhất là trúng. */
export function longestAnswerRate(sets: readonly ReplySet[]): number {
  if (sets.length === 0) return 0
  const longest = sets.filter((set) => set.wrong.every((wrong) => set.reply.en.length > wrong.en.length))
  return longest.length / sets.length
}
