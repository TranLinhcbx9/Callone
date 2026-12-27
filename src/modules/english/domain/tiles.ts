/** Cắt câu tiếng Anh thành mảnh để ghép, và chấm câu đã ghép. */

export interface Tile {
  key: string
  text: string
}

// Những chữ vẫn viết hoa dù đứng đầu câu. Nội dung không mở đầu câu bằng tên riêng nào khác.
const KEEP_CASE: ReadonlySet<string> = new Set([
  'I', "I'm", "I'll", "I've", "I'd",
  'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday',
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
  'English', 'Vietnamese', 'Vietnam', 'Hanoi',
  'Lan', 'Nam', 'Minh', 'Mai', 'Anna', 'Tom', 'Ben',
  'Mr', 'Mrs', 'Ms', 'Dr',
])

const straighten = (text: string) => text.replace(/[‘’]/g, "'").replace(/[“”]/g, '"')

/** Bỏ dấu chấm của chữ viết tắt (Mr. thành Mr, p.m. thành pm), vì dấu đó không phải hết câu. */
function joinAbbreviations(text: string): string {
  return text
    .replace(/\b(Mr|Mrs|Ms|Dr|St)\./g, '$1')
    .replace(
      /\b[A-Za-z](?:\.[A-Za-z])+\b\.?(?=(\s+[A-Z])?)/g,
      // Chữ hoa theo sau thì đó cũng là hết câu: "at nine a.m. See you there."
      (match, next?: string) => match.replaceAll('.', '') + (next ? '.' : ''),
    )
}

/** Các chữ của một đoạn, bỏ dấu câu nhưng giữ nháy đơn: I'll khác Ill. */
function split(text: string): string[] {
  return text
    .replace(/[.,!?;:"…]/g, ' ')
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word))
}

function lowerFirst(word: string, next: string | undefined): string {
  // "May I ...?" là động từ, không phải tháng Năm.
  const modal = word === 'May' && (next === 'I' || next === 'we')
  // Chữ viết tắt (TV, OK) giữ nguyên.
  if (!modal && (KEEP_CASE.has(word) || /^\p{Lu}{2,}$/u.test(word))) return word
  return word.charAt(0).toLowerCase() + word.slice(1)
}

export function wordsOf(en: string): string[] {
  return joinAbbreviations(straighten(en))
    .split(/[.!?…]+/)
    .flatMap((sentence) => split(sentence).map((word, index, all) => (index === 0 ? lowerFirst(word, all[1]) : word)))
}

export function normalizeSentence(text: string): string {
  return split(joinAbbreviations(straighten(text))).join(' ').toLowerCase()
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

const SHUFFLE_TRIES = 4

/** Mảnh của câu cộng mảnh gây nhiễu, đã xáo sao cho các mảnh của câu không nằm sẵn đúng thứ tự. */
export function tilesOf(en: string, extra: readonly string[], rng: () => number): Tile[] {
  const words = wordsOf(en)
  const tiles = [...words, ...extra].map((text, index) => ({ key: `t${index}`, text }))
  if (new Set(tiles.map((tile) => tile.text.toLowerCase())).size < 2) return tiles

  const own = new Set(tiles.slice(0, words.length).map((tile) => tile.key))
  const answer = words.join(' ').toLowerCase()
  const distinct = new Set(words.map((word) => word.toLowerCase())).size >= 2
  const givesAway = (order: readonly Tile[]) =>
    distinct &&
    order
      .filter((tile) => own.has(tile.key))
      .map((tile) => tile.text.toLowerCase())
      .join(' ') === answer

  let order = shuffle(tiles, rng)
  for (let i = 1; i < SHUFFLE_TRIES && givesAway(order); i++) order = shuffle(tiles, rng)
  // rng xấu tới đâu thì xoay vòng cũng ra được một thứ tự khác.
  for (let i = 0; i < tiles.length && givesAway(order); i++) order = [...order.slice(1), order[0]!]
  return order
}

export function endMark(en: string): '?' | '!' | '.' {
  const last = en.replace(/["'”’\s]+$/, '').slice(-1)
  return last === '?' || last === '!' ? last : '.'
}

/** So theo chữ chứ không theo key: hai mảnh "the" đổi chỗ cho nhau vẫn đúng. */
export function isBuilt(picked: readonly Tile[], en: string, orders: readonly string[] = []): boolean {
  const built = normalizeSentence(picked.map((tile) => tile.text).join(' '))
  return [en, ...orders].some((sentence) => normalizeSentence(sentence) === built)
}

/** Chữ (viết thường) nghe giống chữ khác: không dùng làm mảnh gây nhiễu vì nghe không thể phân biệt. */
export const HOMOPHONES: ReadonlySet<string> = new Set([
  'to', 'two', 'too',
  'their', 'there', "they're",
  'your', "you're",
  'its', "it's",
  'for', 'four',
  'by', 'buy', 'bye',
  'here', 'hear',
  'know', 'no',
  'right', 'write',
  'one', 'won',
  'see', 'sea',
  'i', 'eye',
  'hour', 'our',
  'new', 'knew',
  'meet', 'meat',
  'wear', 'where',
  'weather', 'whether',
  'week', 'weak',
])
