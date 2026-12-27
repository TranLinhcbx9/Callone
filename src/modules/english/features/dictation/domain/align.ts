/** Chấm chép: so từng từ giữa lời thoại và chữ người học gõ (thiết kế bản 3, mục 5.5). */

export type Mark =
  | { kind: 'ok' | 'near' | 'wrong'; typed: string; expected: string; line: number }
  | { kind: 'missing'; expected: string; line: number }
  | { kind: 'extra'; typed: string; line: number }

export interface Grade {
  marks: readonly Mark[]
  points: number
  max: number
  percent: number
  /** Có chỗ đúng nhưng thiếu nháy đơn. */
  apostrophe: boolean
}

interface Token {
  /** Chữ gốc kèm dấu câu theo sau, để ô sửa giữ đúng những gì đã gõ. */
  raw: string
  /** Từ trần, để hiện đáp án. */
  word: string
  norm: string
}

interface Expected extends Token {
  line: number
  /** Từ đầu tiên của câu. */
  start: boolean
}

type Kind = 'ok' | 'near' | 'wrong'

interface Pair {
  kind: Kind
  apostrophe: boolean
}

const ONES =
  'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(' ')
const TENS = ',,twenty,thirty,forty,fifty,sixty,seventy,eighty,ninety'.split(',')
const SPELLING: Readonly<Record<string, string>> = {
  okay: 'ok',
  mister: 'mr',
  colour: 'color',
  favourite: 'favorite',
  neighbour: 'neighbor',
  grey: 'gray',
  mum: 'mom',
}
const FILLERS = new Set(['oh', 'um', 'uh', 'ah', 'hmm'])
/** Bỏ nháy đơn thì thành từ khác, nên chỉ là "gần đúng". */
const OTHER_WORD = new Set(['its', 'were', 'well', 'ill', 'id', 'lets'])
const HOMOPHONE_GROUPS = [
  'to too two',
  'your youre',
  'their there theyre',
  'red read',
  'know no',
  'hear here',
  'for four',
  'right write',
  'new knew',
  'our hour',
  'week weak',
  'meet meat',
  'buy by bye',
  'one won',
  'eight ate',
  'where wear',
  'see sea',
  'son sun',
].map((group) => new Set(group.split(' ')))
const SUFFIXES = ['s', 'd', 'ed']
const CONTRACTIONS: Readonly<Record<string, string>> = {
  am: "'m",
  is: "'s",
  has: "'s",
  are: "'re",
  have: "'ve",
  will: "'ll",
  would: "'d",
  had: "'d",
}

const WORD = /[\p{L}\p{N}\p{M}'’‘`´]*[\p{L}\p{N}][\p{L}\p{N}\p{M}'’‘`´]*/gu
const EDGE_QUOTES = /^['’‘`´]+|['’‘`´]+$/g

const bare = (word: string) => word.replaceAll("'", '')

function normalize(word: string): string {
  const lower = word.normalize('NFKC').toLowerCase().replace(/[’‘`´]/g, "'").replace(/^'+|'+$/g, '')
  return SPELLING[lower] ?? lower
}

function tokens(text: string): Token[] {
  const matches = [...text.matchAll(WORD)]
  return matches.flatMap((match, k) => {
    const raw = text.slice(k === 0 ? 0 : match.index, matches[k + 1]?.index ?? text.length).trim()
    const word = match[0].replace(EDGE_QUOTES, '')
    const norm = normalize(match[0])
    if (!/^\d{1,2}$/.test(norm)) return [{ raw, word, norm }]
    // Chữ số thành chữ, không đổi ngược lại: "2" phải còn khớp được cặp đồng âm two/to.
    const value = Number(norm)
    if (value < 20) return [{ raw, word, norm: ONES[value]! }]
    const tens = { raw, word, norm: TENS[Math.floor(value / 10)]! }
    // Phần đơn vị không có chữ gốc riêng.
    return value % 10 === 0 ? [tens] : [tens, { raw: '', word: '', norm: ONES[value % 10]! }]
  })
}

/** Các cách viết liền một từ của hai từ `a b`: rút gọn hoặc từ ghép. */
function fusions(a: string, b: string): string[] {
  const forms = [a + b]
  const both = `${a} ${b}`
  if (both === 'all right') forms.push('alright')
  if (both === 'let us') forms.push("let's")
  if (both === 'will not') forms.push("won't")
  else if (both === 'can not') forms.push("can't", 'cannot')
  else if (b === 'not') forms.push(`${a}n't`)
  const suffix = CONTRACTIONS[b]
  if (suffix && (b !== 'am' || a === 'i')) forms.push(a + suffix)
  return forms
}

/** Hai từ `a b` có bằng một từ `one` không. */
function merged(a: string, b: string, one: string): Pair | null {
  for (const form of fusions(a, b)) {
    if (form === one) return { kind: 'ok', apostrophe: false }
    if (bare(form) === one && form !== one && !OTHER_WORD.has(one)) return { kind: 'ok', apostrophe: true }
  }
  return null
}

/** Khoảng cách sửa, đảo hai chữ kề nhau tính là một. */
function editDistance(a: string, b: string): number {
  const rows = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  )
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      let best = Math.min(rows[i - 1]![j]! + 1, rows[i]![j - 1]! + 1, rows[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1))
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) best = Math.min(best, rows[i - 2]![j - 2]! + 1)
      rows[i]![j] = best
    }
  }
  return rows[a.length]![b.length]!
}

/** `longer` chỉ hơn `stem` một đuôi. Gốc một chữ thì không tính: I/is, a/as là hai từ khác. */
const hasSuffix = (stem: string, longer: string) => stem.length >= 2 && SUFFIXES.some((suffix) => stem + suffix === longer)

const isCannot = (word: string) => word === 'cant' || word === 'cannot'

/** null: không ghép được hai từ này với nhau (từ đệm chỉ ghép với chính nó). */
function compare(expected: string, typed: string, names: ReadonlySet<string>): Pair | null {
  const pair = (kind: Kind, apostrophe = false): Pair => ({ kind, apostrophe })
  if (expected === typed) return pair('ok')
  if (FILLERS.has(expected) || FILLERS.has(typed)) return null
  const e = bare(expected)
  const t = bare(typed)
  // can và can't nghĩa ngược nhau: luôn là sai, dù chỉ lệch một chữ.
  if ((e === 'can' && isCannot(t)) || (t === 'can' && isCannot(e))) return pair('wrong')
  if (e === t) return OTHER_WORD.has(e) ? pair('near') : pair('ok', true)
  if (isCannot(e) && isCannot(t)) return pair('ok')
  if (HOMOPHONE_GROUPS.some((group) => group.has(e) && group.has(t))) return pair('near')
  if (hasSuffix(e, t) || hasSuffix(t, e)) return pair('near')
  if (e.length >= 4 && editDistance(e, t) === 1) return pair('near')
  const name = expected.replace(/'s$/, '')
  if (names.has(name)) {
    const said = bare(typed.replace(/'s$/, ''))
    const distance = editDistance(name, said)
    if (distance <= 1 || (distance === 2 && (name.length >= 4 || name[0] === said[0]))) return pair('near')
  }
  return pair('wrong')
}

/** Giá chính theo thiết kế (0; 0,6; 1) nhân 5 cho thành số nguyên. */
const COST: Readonly<Record<Kind, number>> = { ok: 0, near: 3, wrong: 5 }
const SKIP_COST = 5
/** Giá phụ chỉ quyết định khi giá chính bằng nhau. */
const PRIMARY = 4096

/** Trạng thái sau bước vừa đi, để biết có đang mở một đoạn thiếu hay thừa mới không. */
const PAIRED = 0
const MISSED = 1
const ADDED = 2

interface Step {
  from: number
  kind: Kind | 'missing' | 'extra'
  apostrophe: boolean
  expected: readonly Expected[]
  typed: readonly Token[]
}

function align(expected: readonly Expected[], typed: readonly Token[], names: ReadonlySet<string>): Step[] {
  const width = typed.length + 1
  const at = (i: number, j: number, state: number) => (i * width + j) * 3 + state
  const size = (expected.length + 1) * width * 3
  const cost = new Float64Array(size).fill(Infinity)
  const steps: (Step | undefined)[] = Array.from({ length: size })
  cost[at(0, 0, PAIRED)] = 0

  const singles = new Map<string, Pair | null>()
  const doubles = new Map<string, Pair | null>()
  const cached = (map: Map<string, Pair | null>, key: string, make: () => Pair | null) => {
    let value = map.get(key)
    if (value === undefined) {
      value = make()
      map.set(key, value)
    }
    return value
  }

  const relax = (to: number, total: number, step: Step) => {
    // So chặt: bằng giá thì giữ bước tới trước, tức ghép cặp, rồi thiếu, rồi thừa.
    if (total < cost[to]!) {
      cost[to] = total
      steps[to] = step
    }
  }

  for (let i = 0; i <= expected.length; i++) {
    for (let j = 0; j <= typed.length; j++) {
      for (let state = PAIRED; state <= ADDED; state++) {
        const from = at(i, j, state)
        const base = cost[from]!
        if (base === Infinity) continue
        const e = expected[i]
        const e2 = expected[i + 1]
        const t = typed[j]
        const t2 = typed[j + 1]
        if (e && t) {
          const pair = cached(singles, `${e.norm}\n${t.norm}`, () => compare(e.norm, t.norm, names))
          if (pair) {
            relax(at(i + 1, j + 1, PAIRED), base + COST[pair.kind] * PRIMARY, { from, ...pair, expected: [e], typed: [t] })
          }
        }
        if (e && t && t2) {
          const pair = cached(doubles, `${t.norm}\n${t2.norm}\n${e.norm}`, () => merged(t.norm, t2.norm, e.norm))
          if (pair) relax(at(i + 1, j + 2, PAIRED), base, { from, ...pair, expected: [e], typed: [t, t2] })
        }
        // Không gộp hai từ nằm ở hai câu.
        if (t && e && e2 && e2.line === e.line) {
          const pair = cached(doubles, `${e.norm}\n${e2.norm}\n${t.norm}`, () => merged(e.norm, e2.norm, t.norm))
          if (pair) relax(at(i + 2, j + 1, PAIRED), base, { from, ...pair, expected: [e, e2], typed: [t] })
        }
        if (e) {
          // Mở đoạn thiếu ở đầu câu rẻ hơn giữa câu: bỏ sót cả câu không lấy mất từ của câu bên cạnh.
          const open = state === MISSED ? 0 : e.start ? 1 : 2
          const skip = FILLERS.has(e.norm) ? 0 : SKIP_COST * PRIMARY
          relax(at(i + 1, j, MISSED), base + skip + open, { from, kind: 'missing', apostrophe: false, expected: [e], typed: [] })
        }
        if (t) {
          const open = state === ADDED ? 0 : 1
          const skip = FILLERS.has(t.norm) ? 0 : SKIP_COST * PRIMARY
          relax(at(i, j + 1, ADDED), base + skip + open, { from, kind: 'extra', apostrophe: false, expected: [], typed: [t] })
        }
      }
    }
  }

  let end = at(expected.length, typed.length, PAIRED)
  for (const state of [MISSED, ADDED]) {
    const other = at(expected.length, typed.length, state)
    if (cost[other]! < cost[end]!) end = other
  }
  const path: Step[] = []
  for (let step = steps[end]; step; step = steps[step.from]) path.push(step)
  return path.reverse()
}

function toGrade(marks: readonly Mark[], points: number, max: number, apostrophe: boolean): Grade {
  const percent = max === 0 ? 0 : points === max ? 100 : Math.min(99, Math.round((points / max) * 100))
  return { marks, points, max, percent, apostrophe }
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

/** So cả đoạn một lần. `names`: tên hai nhân vật, được gõ lệch nhiều hơn và được bỏ khi đứng đầu dòng kèm ":". */
export function grade(lines: readonly string[], typed: string, names: readonly string[] = []): Grade {
  const known = new Set(names.map((name) => name.toLowerCase()))
  const text = names.length
    ? typed.replace(new RegExp(`^[ \\t]*(?:${names.map(escapeRegExp).join('|')})[ \\t]*:`, 'gimu'), '')
    : typed
  const expected = lines.flatMap((sentence, line) => tokens(sentence).map((token, i) => ({ ...token, line, start: i === 0 })))

  const marks: Mark[] = []
  let line = 0
  let points = 0
  let max = 0
  let apostrophe = false
  for (const step of align(expected, tokens(text), known)) {
    const words = step.expected.filter((token) => !FILLERS.has(token.norm)).length
    if (step.expected[0]) line = step.expected[0].line
    apostrophe ||= step.apostrophe
    const said = step.typed.map((token) => token.raw).filter(Boolean).join(' ')
    const answer = step.expected.map((token) => token.word).join(' ')
    if (step.kind === 'missing') {
      max += words
      if (words > 0) marks.push({ kind: 'missing', expected: answer, line })
    } else if (step.kind === 'extra') {
      // Từ đệm gõ thêm (và đúng) không phải lỗi.
      if (FILLERS.has(step.typed[0]!.norm)) marks.push({ kind: 'ok', typed: said, expected: '', line })
      else {
        max += 1
        marks.push({ kind: 'extra', typed: said, line })
      }
    } else {
      max += words
      points += step.kind === 'ok' ? words : step.kind === 'near' ? words / 2 : 0
      marks.push({ kind: step.kind, typed: said, expected: answer, line })
    }
  }
  return toGrade(marks, points, max, apostrophe)
}

/** Chấm từng câu với chữ của riêng nó. `mark.line` là số câu trong `lines`. */
export function gradeEach(lines: readonly string[], typed: readonly string[], names: readonly string[] = []): Grade[] {
  return lines.map((sentence, line) => {
    const result = grade([sentence], typed[line] ?? '', names)
    return { ...result, marks: result.marks.map((mark) => ({ ...mark, line })) }
  })
}

export function sumGrades(grades: readonly Grade[]): Grade {
  return toGrade(
    grades.flatMap((item) => item.marks),
    grades.reduce((sum, item) => sum + item.points, 0),
    grades.reduce((sum, item) => sum + item.max, 0),
    grades.some((item) => item.apostrophe),
  )
}

export function isFull(result: Grade): boolean {
  return result.max > 0 && result.points === result.max
}

/** Phần người học đã gõ của từng câu, để điền sẵn ô sửa. */
export function typedByLine(result: Grade, lineCount: number): string[] {
  return Array.from({ length: lineCount }, (_, line) =>
    result.marks.flatMap((mark) => (mark.line === line && mark.kind !== 'missing' && mark.typed ? [mark.typed] : [])).join(' '),
  )
}

/** "3 từ sai, 2 từ thiếu". Rỗng khi không có lỗi. */
export function markSummary(marks: readonly Mark[]): string {
  const labels = { wrong: 'từ sai', missing: 'từ thiếu', near: 'gần đúng', extra: 'từ thừa' } as const
  return (['wrong', 'missing', 'near', 'extra'] as const)
    .flatMap((kind) => {
      const count = marks
        .filter((mark) => mark.kind === kind)
        .reduce((sum, mark) => sum + (mark.kind === 'missing' ? mark.expected.split(' ').length : 1), 0)
      return count > 0 ? [`${count} ${labels[kind]}`] : []
    })
    .join(', ')
}

/** Bàn phím Telex hay VNI để lại đ hoặc dấu tiếng Việt. Nháy cong, gạch dài không tính. */
export function looksVietnamese(typed: string): boolean {
  return /[đĐ]/.test(typed) || /[\u0300-\u0303\u0306\u0309\u031B\u0323]/.test(typed.normalize('NFD'))
}

/** Số từ, không kể từ đệm. */
export function wordCount(text: string): number {
  return tokens(text).filter((token) => !FILLERS.has(token.norm)).length
}

/** Chỉ lệch đuôi -s, -d, -ed. */
export function isEndingOnly(typed: string, expected: string): boolean {
  const [t, e] = [typed, expected].map((text) => bare(tokens(text)[0]?.norm ?? ''))
  return hasSuffix(t!, e!) || hasSuffix(e!, t!)
}
