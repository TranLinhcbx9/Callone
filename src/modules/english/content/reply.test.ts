import { describe, expect, it } from 'vitest'
import { choicesOf } from '@/modules/english/content/reply'
import type { ReplySet } from '@/modules/english/content/types'
import { seededRandom } from '@/modules/english/domain/random'

const set: ReplySet = {
  reply: { en: 'To go, please.', vi: 'Mang đi ạ.' },
  wrong: [
    { en: 'For here, please.', why: 'Uống tại quán.' },
    { en: "I'm going now.", why: 'Mình đi đây.' },
  ],
}

describe('choicesOf', () => {
  it('đủ ba lựa chọn, một đúng, câu sai kèm lý do', () => {
    const choices = choicesOf(set, seededRandom(1))
    expect(choices).toHaveLength(3)
    expect(choices.filter((c) => c.correct)).toEqual([{ en: 'To go, please.', correct: true }])
    expect(choices.filter((c) => !c.correct).map((c) => c.why).sort()).toEqual(['Mình đi đây.', 'Uống tại quán.'])
  })

  it('cùng hạt giống ra cùng thứ tự, và đáp án không đứng yên một chỗ', () => {
    expect(choicesOf(set, seededRandom(7))).toEqual(choicesOf(set, seededRandom(7)))
    const places = new Set(
      Array.from({ length: 40 }, (_, seed) => choicesOf(set, seededRandom(seed)).findIndex((c) => c.correct)),
    )
    expect([...places].sort()).toEqual([0, 1, 2])
  })
})
