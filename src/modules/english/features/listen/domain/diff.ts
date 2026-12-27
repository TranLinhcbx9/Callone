/** Tìm chỗ hai câu gần giống nhau khác nhau, để tô nổi. */

export interface DiffParts {
  before: string
  diff: string
  after: string
}

const bare = (word: string) => word.toLowerCase().replace(/^[^a-z0-9']+|[^a-z0-9']+$/g, '')

/** Tách `en` thành ba phần: từ đầu giống nhau, đoạn khác `other`, từ cuối giống nhau. Ghép lại đúng bằng `en`. */
export function diffParts(en: string, other: string): DiffParts {
  const words = [...en.matchAll(/\S+/g)]
  const mine = words.map((match) => bare(match[0]))
  const theirs = other.split(/\s+/).filter(Boolean).map(bare)
  const limit = Math.min(mine.length, theirs.length)

  let head = 0
  while (head < limit && mine[head] === theirs[head]) head++
  let tail = 0
  while (tail < limit - head && mine[mine.length - 1 - tail] === theirs[theirs.length - 1 - tail]) tail++

  const first = words[head]
  const last = words[words.length - 1 - tail]
  // Câu này không có từ nào riêng (câu kia chèn thêm): không tô gì.
  if (!first || !last || head > words.length - 1 - tail) return { before: en, diff: '', after: '' }

  const from = first.index
  let to = last.index + last[0].length
  // Dấu câu cuối không thuộc từ khác nhau.
  to -= /[.,!?;:]*$/.exec(en.slice(from, to))![0].length
  return { before: en.slice(0, from), diff: en.slice(from, to), after: en.slice(to) }
}
