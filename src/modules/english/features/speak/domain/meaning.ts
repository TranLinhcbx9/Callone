/**
 * So câu người học gõ với các ý soạn sẵn. Không hiểu nghĩa: chỉ tìm cụm từ.
 * Nguyên tắc: không chắc thì nói "không chắc", chỉ nói "lệch" khi có bằng chứng rõ.
 * Chỉ dùng "import type" cho đường dẫn @/ để script soạn nội dung chạy được file này bằng Node.
 */
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

export type Verdict = 'match' | 'unsure' | 'no'

export interface Judgement {
  verdict: Verdict
  /** Chỉ có khi "no". */
  why?: string
}

const BREAK = '|'
const NEGATED_WHY = 'câu này đang nói ngược lại ý cần nói'
const MAX_WORDS = 25
/** Số từ tối đa nhìn ngược lại để tìm từ phủ định. */
const NEGATION_REACH = 3

const ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten',
  'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
]
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety']

const numberWords = (n: number): string =>
  n < 20 ? ONES[n]! : `${TENS[Math.floor(n / 10)]}${n % 10 ? ` ${ONES[n % 10]}` : ''}`

// Thứ tự quan trọng: dạng riêng (can't, won't) phải đi trước dạng chung n't.
const CONTRACTIONS: readonly [RegExp, string][] = [
  [/\bcan't\b|\bcannot\b/g, 'can not'],
  [/\bwon't\b/g, 'will not'],
  [/n't\b/g, ' not'],
  [/\bi'm\b/g, 'i am'],
  [/'ll\b/g, ' will'],
  [/'re\b/g, ' are'],
  [/'ve\b/g, ' have'],
  [/\b(i|you|we|they|he|she)'d\b/g, '$1 would'],
  // Chỉ bung 's ở những từ chắc chắn không phải sở hữu.
  [/\b(that|it|what|where|he|she|there|how|when|who|why|here|name|one|everything|nothing)'s\b/g, '$1 is'],
  [/\bgonna\b/g, 'going to'],
  [/\bwanna\b/g, 'want to'],
]

const FILLER = /^(um|uh|er|ah|hmm|oh)$/
const NEGATION = /^(not|never|without)$/
/** Sau những từ này, phủ định phía trước không còn tác dụng: "not for here, just to go". */
const NEGATION_END = /^(just|only|but)$/
/** Cụm đưa đẩy có chữ "not": không phải phủ định ý, nhưng người nói đang lưỡng lự. */
const HEDGES = ['why not', 'i do not mind', 'do not mind', 'i do not know', 'not sure', 'do not worry']

/** Từ đã thường hóa; '|' là chỗ ngắt vế. */
export function tokensOf(text: string): string[] {
  let normal = text
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\b\d{1,2}\b/g, (digits) => numberWords(Number(digits)))
  for (const [from, to] of CONTRACTIONS) normal = normal.replace(from, to)
  return (
    normal
      .replace(/[.,!?;:]/g, ` ${BREAK} `)
      .replace(/[^a-z' |]/g, ' ')
      .split(/\s+/)
      .filter((word) => word !== '' && !FILLER.test(word))
      // Người học hay lặp từ khi ngập ngừng: "I I would like".
      .filter((word, index, all) => word !== all[index - 1])
  )
}

const wordsOnly = (tokens: readonly string[]) => tokens.filter((token) => token !== BREAK)

/** Mọi chỗ khớp mẫu, mỗi chỗ là vị trí các từ. `gap` là số từ được chen giữa hai từ của mẫu. */
function findAll(tokens: readonly string[], pattern: string, gap: number): number[][] {
  const parts = pattern.split(' ').map((part) => part.split('|'))
  const found: number[][] = []
  for (let start = 0; start < tokens.length; start++) {
    if (!parts[0]!.includes(tokens[start]!)) continue
    const positions = [start]
    let at = start
    for (const options of parts.slice(1)) {
      let next = at + 1
      let skipped = 0
      // Chỗ ngắt vế không tính là một từ chen giữa.
      while (next < tokens.length && !options.includes(tokens[next]!)) {
        if (tokens[next] !== BREAK && ++skipped > gap) break
        next++
      }
      if (next >= tokens.length || skipped > gap) break
      positions.push(next)
      at = next
    }
    if (positions.length === parts.length) found.push(positions)
  }
  return found
}

/** Vị trí từ phủ định đang phủ lên từ ở `index`, hoặc -1. Không nhìn qua chỗ ngắt vế. */
function negationBefore(tokens: readonly string[], index: number): number {
  let seen = 0
  for (let at = index - 1; at >= 0 && seen < NEGATION_REACH; at--) {
    const token = tokens[at]!
    if (token === BREAK || NEGATION_END.test(token)) return -1
    if (NEGATION.test(token)) return at
    seen++
  }
  return -1
}

/** Thay đoạn từ `from` tới `to` bằng một chỗ ngắt, để hai bên không dính thành cụm mới. */
const cut = (tokens: readonly string[], from: number, to: number) => [
  ...tokens.slice(0, from),
  BREAK,
  ...tokens.slice(to + 1),
]

function cutAll(tokens: string[], pattern: string): { tokens: string[]; found: boolean } {
  let rest = tokens
  let found = false
  for (let match = findAll(rest, pattern, 0)[0]; match; match = findAll(rest, pattern, 0)[0]) {
    rest = cut(rest, match[0]!, match.at(-1)!)
    found = true
  }
  return { tokens: rest, found }
}

/** Bỏ cụm vô hại và cụm đưa đẩy. */
function removeHarmless(tokens: string[], ignore: readonly string[]): { tokens: string[]; hedged: boolean } {
  let rest = tokens
  for (const pattern of ignore) rest = cutAll(rest, pattern).tokens
  let hedged = false
  for (const pattern of HEDGES) {
    const result = cutAll(rest, pattern)
    rest = result.tokens
    hedged ||= result.found
  }
  return { tokens: rest, hedged }
}

type Wrong = NonNullable<TurnAnswers['wrong']>[number]

/**
 * Tìm ý trái thật sự. Cụm trái nằm trọn trong một ý đã khớp ("a lot" trong "not a lot") thì bỏ qua.
 * Cụm trái bị phủ định ("not for here, to go") thì xóa cả từ phủ định lẫn cụm đó rồi xét tiếp.
 */
function findWrong(tokens: string[], answers: TurnAnswers): { tokens: string[]; wrong: Wrong | null } {
  let rest = tokens
  // Tính lại sau mỗi lần cắt vì vị trí các từ đã dịch đi.
  const ideaSpans = () => answers.ideas.flatMap((group) => group.flatMap((pattern) => findAll(rest, pattern, 1)))
  let wrong: Wrong | null = null
  for (const candidate of answers.wrong ?? []) {
    for (;;) {
      const spans = ideaSpans()
      const match = findAll(rest, candidate.pattern, 0).find(
        (positions) =>
          !spans.some((span) => span.length > positions.length && positions.every((at) => span.includes(at))),
      )
      if (!match) break
      const negation = negationBefore(rest, match[0]!)
      if (negation < 0) {
        wrong = candidate
        break
      }
      rest = cut(rest, negation, match.at(-1)!)
    }
  }
  return { tokens: rest, wrong }
}

/** Ý nào thiếu, ý nào chỉ xuất hiện ở dạng phủ định, và những từ đã dùng cho ý. */
function findIdeas(tokens: readonly string[], ideas: TurnAnswers['ideas']) {
  const used = new Set<number>()
  let missing = false
  let negated = false
  for (const group of ideas) {
    let present = false
    let denied = false
    for (const pattern of group) {
      // Mẫu có sẵn từ phủ định ("not bad", "no thanks") thì phủ định là một phần của ý.
      const ownNegation = pattern.split(' ').some((word) => NEGATION.test(word) || word === 'no')
      for (const match of findAll(tokens, pattern, 1)) {
        const inner = tokens
          .slice(match[0]!, match.at(-1))
          .some((word, offset) => NEGATION.test(word) && !match.includes(offset + match[0]!))
        if (inner || (!ownNegation && negationBefore(tokens, match[0]!) >= 0)) denied = true
        else {
          present = true
          for (const at of match) used.add(at)
        }
      }
    }
    if (present) continue
    if (denied) negated = true
    else missing = true
  }
  return { used, missing, negated }
}

/** Trống thì trả null. `exact: false` bỏ bước so nguyên văn, để test bộ ý. */
export function judge(text: string, answers: TurnAnswers, options: { exact?: boolean } = {}): Judgement | null {
  const said = tokensOf(text)
  if (wordsOnly(said).length === 0) return null

  if (options.exact !== false) {
    const sentence = wordsOnly(said).join(' ')
    if ([answers.reply, ...answers.accept].some((known) => wordsOnly(tokensOf(known)).join(' ') === sentence)) {
      return { verdict: 'match' }
    }
  }

  const harmless = removeHarmless(said, answers.ignore ?? [])
  const { tokens, wrong } = findWrong(harmless.tokens, answers)
  const { used, missing, negated } = findIdeas(tokens, answers.ideas)

  // Có ý trái mà vẫn đủ ý: người học đang tự sửa lời, không kết luận.
  if (wrong) return negated || missing ? { verdict: 'no', why: wrong.why } : { verdict: 'unsure' }
  if (negated) return answers.question ? { verdict: 'unsure' } : { verdict: 'no', why: NEGATED_WHY }
  const unsure =
    missing ||
    harmless.hedged ||
    wordsOnly(tokens).length > MAX_WORDS ||
    tokens.some((word, at) => NEGATION.test(word) && !used.has(at)) ||
    (answers.doubt ?? []).some((pattern) => findAll(tokens, pattern, 0).length > 0)
  return { verdict: unsure ? 'unsure' : 'match' }
}
