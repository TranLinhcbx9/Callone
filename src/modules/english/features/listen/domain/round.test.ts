import { describe, expect, it } from 'vitest'
import { SITUATIONS } from '@/modules/english/content/situations'
import type { Situation } from '@/modules/english/content/types'
import { PAIRS } from '@/modules/english/features/listen/content/pairs'
import {
  buildRound,
  dictationSentences,
  distractorPool,
  pickDistractors,
  playedLine,
} from '@/modules/english/features/listen/domain/round'
import type { ListenPair, Question, Sentence } from '@/modules/english/features/listen/domain/types'
import { seededRandom } from '@/modules/english/domain/random'
import { HOMOPHONES, wordsOf } from '@/modules/english/domain/tiles'

const line = (en: string) => ({ en, vi: `nghĩa của ${en}` })

const pairs: ListenPair[] = Array.from({ length: 20 }, (_, i) => ({
  id: `pair/p${i}`,
  a: line(`Left sentence ${i}.`),
  b: line(`Right sentence ${i}.`),
  note: 'khác nhau',
}))

const sentences: Sentence[] = Array.from({ length: 12 }, (_, i) => ({
  id: `shop/${i + 1}/them`,
  ...line(`Please bring me item number ${'x'.repeat(i + 1)}.`),
}))

const pool = ['apple', 'river', 'green', 'please', 'to']

const build = (seed: number, input: Partial<Parameters<typeof buildRound>[0]> = {}) =>
  buildRound({ pairs, sentences, pool, missed: [], rng: seededRandom(seed), ...input })

const kinds = (round: Question[]) => round.map((question) => question.kind)
const ids = (round: Question[]) => round.map((question) => question.id)

const situation = (turns: [string | null, string][], closing?: string) =>
  ({
    id: 'shop',
    turns: turns.map(([partner, reply]) => ({ ...(partner ? { partner: line(partner) } : {}), reply: line(reply) })),
    ...(closing ? { closing: line(closing) } : {}),
  }) as unknown as Situation

describe('dictationSentences', () => {
  it('lấy câu 4 đến 9 từ, id theo lượt và vai, bỏ câu trùng và câu kết', () => {
    const result = dictationSentences([
      situation(
        [
          [null, 'Can I have some water?'],
          ['How are you today?', 'Fine, thanks.'],
          ['one two three four five six seven eight nine ten', 'can i have some water'],
        ],
        'See you again very soon.',
      ),
    ])
    expect(result.map((sentence) => sentence.id)).toEqual(['shop/1/you', 'shop/2/them'])
    expect(result[1]).toMatchObject({ en: 'How are you today?', vi: 'nghĩa của How are you today?' })
  })
})

describe('distractorPool', () => {
  it('gồm mọi từ khác nhau, kể cả câu kết', () => {
    const result = distractorPool([situation([['Hello there.', 'Hello again.']], 'Goodbye now.')])
    expect(result).toEqual(['hello', 'there', 'again', 'goodbye', 'now'])
  })
})

describe('pickDistractors', () => {
  it('hai từ khác nhau, không đồng âm, không trùng từ của câu', () => {
    const words = ['Apple', 'apple', 'to', 'your', 'PLEASE', 'river']
    for (let seed = 0; seed < 30; seed++) {
      const picked = pickDistractors('Please sit down now.', words, seededRandom(seed))
      expect(picked.map((word) => word.toLowerCase()).sort()).toEqual(['apple', 'river'])
    }
  })

  it('kho thiếu thì lấy được bao nhiêu hay bấy nhiêu', () => {
    expect(pickDistractors('Sit down.', ['sit', 'two'], seededRandom(1))).toEqual([])
  })
})

describe('buildRound', () => {
  it('5 cặp và 5 câu ghép, xen kẽ, bắt đầu bằng cặp', () => {
    const round = build(1)
    expect(kinds(round)).toEqual(Array.from({ length: 10 }, (_, i) => (i % 2 ? 'dictation' : 'pair')))
    expect(new Set(ids(round)).size).toBe(10)
  })

  it('cùng hạt giống ra cùng lượt', () => {
    expect(build(7)).toEqual(build(7))
  })

  it('thiếu câu ghép thì lấp bằng cặp', () => {
    expect(kinds(build(1, { sentences: [] }))).toEqual(Array(10).fill('pair'))
    const two = kinds(build(1, { sentences: sentences.slice(0, 2) }))
    expect(two.filter((kind) => kind === 'dictation')).toHaveLength(2)
    expect(two).toHaveLength(10)
  })

  it('mảnh gồm đủ từ của câu và hai mảnh gây nhiễu', () => {
    const question = build(3).find((item) => item.kind === 'dictation')!
    expect(question.tiles).toHaveLength(wordsOf(question.en).length + 2)
  })

  it('ưu tiên câu sai mới nhất, tối đa bốn, bỏ qua id lạ', () => {
    const missed = [...pairs.slice(0, 4).map((pair) => pair.id), 'shop/1/them', 'shop/2/them', 'pair/unknown']
    for (let seed = 0; seed < 30; seed++) {
      const got = ids(build(seed, { missed })).filter((id) => missed.includes(id))
      expect(got.sort()).toEqual(['pair/p2', 'pair/p3', 'shop/1/them', 'shop/2/them'])
    }
  })

  it('kho nhỏ toàn câu sai vẫn đủ mười câu', () => {
    const few = pairs.slice(0, 5)
    const small = sentences.slice(0, 5)
    const missed = [...few, ...small].map((item) => item.id)
    expect(build(1, { pairs: few, sentences: small, missed })).toHaveLength(10)
  })

  it('chạy được với nội dung thật', () => {
    const real = dictationSentences(SITUATIONS)
    const words = distractorPool(SITUATIONS)
    for (let seed = 0; seed < 100; seed++) {
      const missed = seed % 2 ? [PAIRS[seed % PAIRS.length]!.id, real[seed % real.length]!.id] : []
      const round = buildRound({ pairs: PAIRS, sentences: real, pool: words, missed, rng: seededRandom(seed) })
      expect(round).toHaveLength(10)
      expect(new Set(ids(round)).size).toBe(10)
      for (const id of missed) expect(ids(round)).toContain(id)
      for (const question of round) {
        if (question.kind !== 'dictation') continue
        const own = wordsOf(question.en).map((word) => word.toLowerCase())
        const extra = question.tiles.map((tile) => tile.text.toLowerCase())
        for (const word of own) extra.splice(extra.indexOf(word), 1)
        expect(extra).toHaveLength(2)
        expect(new Set(extra).size).toBe(2)
        expect(extra.filter((word) => own.includes(word) || HOMOPHONES.has(word))).toEqual([])
      }
    }
  })
})

describe('buildRound, thứ tự ưu tiên và ngẫu nhiên', () => {
  it('nhiều câu sai thì lấy bốn câu mới nhất', () => {
    const missed = pairs.slice(0, 7).map((pair) => pair.id)
    for (let seed = 0; seed < 30; seed++) {
      const got = ids(build(seed, { missed })).filter((id) => missed.includes(id))
      expect(got.sort()).toEqual(['pair/p3', 'pair/p4', 'pair/p5', 'pair/p6'])
    }
  })

  it('câu máy đọc và thứ tự lựa chọn đều có đủ hai phía', () => {
    const questions = Array.from({ length: 20 }, (_, seed) => build(seed))
      .flat()
      .flatMap((question) => (question.kind === 'pair' ? [question] : []))
    expect(new Set(questions.map((question) => `${question.played}/${question.order.join('')}`)).size).toBe(4)
  })

  it('chỉ một tình huống cũng dựng đủ mười câu', () => {
    for (const only of SITUATIONS) {
      const round = build(2, { sentences: dictationSentences([only]), pool: distractorPool([only]) })
      expect(round).toHaveLength(10)
    }
  })
})

describe('playedLine', () => {
  it('là câu máy đọc', () => {
    for (const question of build(5)) {
      const expected = question.kind === 'pair' ? question.pair[question.played].en : question.en
      expect(playedLine(question).en).toBe(expected)
    }
  })
})
