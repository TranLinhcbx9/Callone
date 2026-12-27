import { describe, expect, it } from 'vitest'
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'
import { judge, tokensOf } from '@/modules/english/features/speak/domain/meaning'

const why = 'Sai ý.'
const wrong = (...patterns: string[]) => patterns.map((pattern) => ({ pattern, why }))

/** Dữ liệu mẫu của bài coffee trong thiết kế 3.8. */
const COFFEE: TurnAnswers[] = [
  {
    reply: 'Can I have an iced coffee, please?',
    accept: ["I'd like an iced coffee, please.", 'Could I get an iced coffee?', 'One iced coffee, please.'],
    ideas: [
      ['iced|ice coffee', 'coffee with ice', 'cold coffee'],
      ['can|could|may i have|get', 'i would like', 'i will have|take|get', 'i want', 'give me', 'get me', 'one', 'please'],
    ],
    wrong: wrong('hot', 'tea', 'can|could you have|get'),
  },
  {
    reply: 'A small one, please.',
    accept: ['Small, please.', 'Just a small.', "I'll have a small."],
    ideas: [['small', 'smallest']],
    wrong: wrong('medium', 'large', 'big'),
  },
  {
    reply: 'To go, please.',
    accept: ['Takeaway, please.', "I'll take it to go.", "It's to go, thanks."],
    ideas: [['to go', 'take away', 'takeaway', 'take out', 'takeout', 'take it with me', 'take it home']],
    wrong: wrong('for here', 'drink it here', 'stay here', 'eat in', 'have it here'),
  },
  {
    reply: 'Just a little, please.',
    accept: ['A little bit, please.', 'Not too much, please.', 'Yes, but just a little.'],
    ideas: [['little', 'a bit', 'not much', 'not too much', 'not a lot', 'less sugar', 'half sugar']],
    wrong: wrong('no sugar', 'without sugar', 'a lot', 'lots of sugar', 'extra sugar'),
  },
  {
    reply: "No, that's it, thanks.",
    accept: ["No, that's all, thank you.", 'Nothing else, thanks.', "No, I'm good, thanks."],
    ideas: [['that is it|all|everything', 'nothing else', 'no thanks', 'no thank you', 'i am good|fine|okay', 'just that']],
    wrong: wrong('me too', 'one more', 'another', 'can|could i'),
  },
  {
    reply: 'Can I pay by card?',
    accept: ['Do you take cards?', 'Is card okay?', 'Can I use my card?'],
    ideas: [['card|cards'], ['pay', 'take', 'accept', 'use', 'okay|ok|fine', 'by card']],
    wrong: wrong('your card', 'how much', 'cash'),
    question: true,
  },
]

const TABLE: [turn: number, verdict: string, sentences: string][] = [
  [1, 'match', "Um, I'd like a cold coffee please|i want one ice coffee|not hot, iced coffee please"],
  [1, 'no', "can I have a hot coffee|iced tea please|I don't want an iced coffee"],
  [1, 'unsure', 'coffee please|can you have an iced coffee please'],
  [2, 'match', 'the small one thanks|can I get a small'],
  [2, 'no', 'a large one please|medium'],
  [2, 'unsure', "yes please|this one|Why not, a small one|why not a small one|I don't mind, small"],
  [3, 'match', "I'll take it away|not for here, to go"],
  [3, 'no', 'for here please|no, not to go'],
  [3, 'unsure', "I'm going now"],
  [4, 'match', 'no, just a little|not a lot'],
  [4, 'no', 'no sugar thanks|a lot of sugar'],
  [4, 'unsure', "yes please|a small one please|No I don't. Just a little|no I don't just a little"],
  [5, 'match', "no, I'm good|nothing else"],
  [5, 'no', 'me too thanks|yes, one more'],
  [5, 'unsure', 'yes|okay'],
  [6, 'match', 'do you accept credit card|is it okay to pay with card'],
  [6, 'no', 'how much is it|can I pay cash|can I have your card'],
  [6, 'unsure', 'can I not pay by card'],
]

describe('judge', () => {
  it.each(TABLE)('bài coffee lượt %i ra %s', (turn, verdict, sentences) => {
    for (const sentence of sentences.split('|')) {
      expect(judge(sentence, COFFEE[turn - 1]!)?.verdict, sentence).toBe(verdict)
    }
  })

  it('câu mẫu và cách nói khác ra match cả khi bỏ bước so nguyên văn', () => {
    for (const set of COFFEE) {
      for (const sentence of [set.reply, ...set.accept]) {
        expect(judge(sentence, set, { exact: false })?.verdict, sentence).toBe('match')
      }
    }
  })

  it('trống thì trả null', () => {
    expect(judge('', COFFEE[0]!)).toBeNull()
    expect(judge('  um, ... ', COFFEE[0]!)).toBeNull()
  })

  it('lý do: chữ của mẫu trái ý, hoặc câu nói ngược ý', () => {
    expect(judge('a large one', COFFEE[1]!)).toEqual({ verdict: 'no', why })
    expect(judge("I don't want an iced coffee", COFFEE[0]!)).toEqual({
      verdict: 'no',
      why: 'câu này đang nói ngược lại ý cần nói',
    })
  })

  it('có ý trái nhưng đủ mọi ý là tự sửa lời: không chắc', () => {
    expect(judge('a large one, sorry, a small one', COFFEE[1]!)?.verdict).toBe('unsure')
  })

  it('cắt hai cụm trái bị phủ định trong một câu, vị trí không bị lệch', () => {
    expect(judge('not for here, not eat in, to go', COFFEE[2]!)?.verdict).toBe('match')
  })

  it('dài quá 25 từ thì không chắc', () => {
    const long = 'small please and then I will tell you a very long story about my day which has many words in it and never really stops at all'
    expect(judge(long, COFFEE[1]!)?.verdict).toBe('unsure')
  })

  it('lượt 3 của pharmacy: ignore và doubt', () => {
    const set: TurnAnswers = {
      reply: 'No, just a sore throat.',
      accept: [],
      ideas: [['sore throat']],
      ignore: ['no fever', 'do not have a fever'],
      doubt: ['yes', 'yeah', 'fever'],
    }
    expect(judge('no fever but a sore throat', set)?.verdict).toBe('match')
    expect(judge('yes, just a sore throat', set)?.verdict).toBe('unsure')
  })
})

describe('tokensOf', () => {
  it('bung rút gọn, số thành chữ, bỏ tiếng đệm và từ lặp, giữ chỗ ngắt vế', () => {
    expect(tokensOf("When's breakfast?")).toEqual(['when', 'is', 'breakfast', '|'])
    expect(tokensOf("Um, I I can’t pay 25")).toEqual(['|', 'i', 'can', 'not', 'pay', 'twenty', 'five'])
    expect(tokensOf("I'm gonna go")).toEqual(['i', 'am', 'going', 'to', 'go'])
  })
})
