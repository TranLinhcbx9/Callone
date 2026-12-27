/** Dựng một lượt nghe. Mọi thứ ngẫu nhiên được quyết ở đây, lúc vẽ không cần rng. */
import type { Line, Situation } from '@/modules/english/content/types'
import type { ListenPair, Question, Sentence, Side } from '@/modules/english/features/listen/domain/types'
import { HOMOPHONES, normalizeSentence, tilesOf, wordsOf } from '@/modules/english/domain/tiles'

export const ROUND_SIZE = 10
export const DICTATIONS = 5
/** Số câu sai cũ được ưu tiên trong một lượt. */
export const MAX_PRIORITY = 4

const MIN_WORDS = 4
const MAX_WORDS = 9
const DISTRACTORS = 2

/** Câu để nghe rồi ghép: lời người kia và câu đáp đúng, đủ dài để đáng ghép mà không quá dài. */
export function dictationSentences(situations: readonly Situation[]): Sentence[] {
  const seen = new Set<string>()
  const sentences: Sentence[] = []
  for (const { id, turns } of situations) {
    turns.forEach((turn, index) => {
      for (const [role, line] of [['them', turn.partner], ['you', turn.reply]] as const) {
        if (!line) continue
        const length = wordsOf(line.en).length
        const key = normalizeSentence(line.en)
        if (length < MIN_WORDS || length > MAX_WORDS || seen.has(key)) continue
        seen.add(key)
        sentences.push({ id: `${id}/${index + 1}/${role}`, en: line.en, vi: line.vi })
      }
    })
  }
  return sentences
}

/** Kho mảnh gây nhiễu: mọi từ khác nhau trong lời thoại. */
export function distractorPool(situations: readonly Situation[]): string[] {
  const words = new Map<string, string>()
  for (const { turns, closing } of situations) {
    for (const line of [...turns.flatMap((turn) => [turn.partner, turn.reply]), closing]) {
      if (!line) continue
      for (const word of wordsOf(line.en)) {
        const key = word.toLowerCase()
        if (!words.has(key)) words.set(key, word)
      }
    }
  }
  return [...words.values()]
}

function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/** Tối đa hai từ không có trong câu và không nghe giống từ khác. */
export function pickDistractors(en: string, pool: readonly string[], rng: () => number): string[] {
  const own = new Set(wordsOf(en).map((word) => word.toLowerCase()))
  const usable = new Map(
    pool
      .map((word) => [word.toLowerCase(), word] as const)
      .filter(([key]) => !own.has(key) && !HOMOPHONES.has(key)),
  )
  return shuffle([...usable.values()], rng).slice(0, DISTRACTORS)
}

export interface RoundInput {
  pairs: readonly ListenPair[]
  sentences: readonly Sentence[]
  pool: readonly string[]
  /** Id câu sai lần trước, mới nhất ở cuối. */
  missed: readonly string[]
  rng: () => number
}

export function buildRound({ pairs, sentences, pool, missed, rng }: RoundInput): Question[] {
  const dictationQuota = Math.min(DICTATIONS, sentences.length)
  const pairQuota = Math.min(ROUND_SIZE - dictationQuota, pairs.length)

  const pairById = new Map(pairs.map((pair) => [pair.id, pair]))
  const sentenceById = new Map(sentences.map((sentence) => [sentence.id, sentence]))
  const pickedPairs: ListenPair[] = []
  const pickedSentences: Sentence[] = []

  // Câu sai mới nhất trước. Id lạ thì bỏ qua.
  for (let i = missed.length - 1; i >= 0; i--) {
    if (pickedPairs.length + pickedSentences.length >= MAX_PRIORITY) break
    const pair = pairById.get(missed[i]!)
    const sentence = sentenceById.get(missed[i]!)
    if (pair && pickedPairs.length < pairQuota) pickedPairs.push(pair)
    else if (sentence && pickedSentences.length < dictationQuota) pickedSentences.push(sentence)
  }

  // Lấp bằng câu chưa từng sai. Câu sai còn lại chỉ dùng khi thiếu: đủ 10 câu quan trọng hơn giới hạn ưu tiên.
  const wrong = new Set(missed)
  const fill = <T extends { id: string }>(picked: T[], all: readonly T[], quota: number) => {
    const rest = shuffle(all.filter((item) => !picked.includes(item)), rng)
    const ordered = [...rest.filter((item) => !wrong.has(item.id)), ...rest.filter((item) => wrong.has(item.id))]
    picked.push(...ordered.slice(0, quota - picked.length))
  }
  fill(pickedPairs, pairs, pairQuota)
  fill(pickedSentences, sentences, dictationQuota)

  const asPairs = shuffle(pickedPairs, rng).map((pair): Question => {
    const played: Side = rng() < 0.5 ? 'a' : 'b'
    const order: [Side, Side] = rng() < 0.5 ? ['a', 'b'] : ['b', 'a']
    return { kind: 'pair', id: pair.id, pair, played, order }
  })
  const asDictations = shuffle(pickedSentences, rng).map(
    (sentence): Question => ({
      kind: 'dictation',
      ...sentence,
      tiles: tilesOf(sentence.en, pickDistractors(sentence.en, pool, rng), rng),
    }),
  )

  // Xen kẽ, bắt đầu bằng cặp. Loại nào dư thì dồn xuống cuối.
  const round: Question[] = []
  for (let i = 0; i < Math.max(asPairs.length, asDictations.length); i++) {
    round.push(...asPairs.slice(i, i + 1), ...asDictations.slice(i, i + 1))
  }
  return round
}

/** Câu máy đã đọc, kèm nghĩa. */
export function playedLine(question: Question): Line {
  return question.kind === 'pair' ? question.pair[question.played] : { en: question.en, vi: question.vi }
}
