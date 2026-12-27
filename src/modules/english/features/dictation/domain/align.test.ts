import { describe, expect, it } from 'vitest'
import { plant } from '@/modules/english/features/dictation/content/scenes/plant'
import {
  grade,
  gradeEach,
  isEndingOnly,
  isFull,
  looksVietnamese,
  markSummary,
  sumGrades,
  typedByLine,
  wordCount,
} from '@/modules/english/features/dictation/domain/align'

const PLANT = plant.lines.map((line) => line.en)
const NAMES = ['Nora', 'Sam']

const one = (sentence: string, typed: string, names: string[] = []) => grade([sentence], typed, names)
const kinds = (sentence: string, typed: string, names: string[] = []) => one(sentence, typed, names).marks.map((mark) => mark.kind)
const score = (sentence: string, typed: string) => {
  const { points, max } = one(sentence, typed)
  return [points, max]
}

describe('bảng ví dụ 5.5', () => {
  it.each([
    ["I'm not making a sandwich.", 'i am not making sandwich', 4, 5, false],
    ['It was written in big red letters.', 'It was writen in big read letter', 5.5, 7, false],
    ['You owe me lunch.', 'you all me a lunch', 3, 5, false],
    ['Meet me at seven thirty.', 'meet me at 7:30', 5, 5, false],
    ["I don't know. People are strange.", "i dont know people're strange", 6, 6, true],
    ['Oh. Was that your name?', "was that you're name", 3.5, 4, false],
    ['We need two tickets.', 'we need to tickets', 3.5, 4, false],
  ])('%s', (sentence, typed, points, max, apostrophe) => {
    const result = one(sentence, typed)
    expect([result.points, result.max, result.apostrophe]).toEqual([points, max, apostrophe])
  })
})

describe('số, đồng âm và can', () => {
  it.each([
    ['to', '2', 'two'],
    ['for', '4', 'four'],
    ['won', '1', 'one'],
    ['ate', '8', 'eight'],
  ])('%s và %s: gần đúng ở cả hai chiều', (word, digit, number) => {
    expect(kinds(word, digit)).toEqual(['near'])
    expect(kinds(word, number)).toEqual(['near'])
    expect(kinds(number, word)).toEqual(['near'])
    expect(kinds(number, digit)).toEqual(['ok'])
  })

  it('chữ số từ 20 thành hai từ và giữ chữ đã gõ', () => {
    const result = one('I have twenty one.', 'i have 21')
    expect(isFull(result)).toBe(true)
    expect(typedByLine(result, 1)).toEqual(['i have 21'])
  })

  it("can và can't luôn là sai", () => {
    expect(kinds("I can't go", 'i can go')).toEqual(['ok', 'wrong', 'ok'])
    expect(kinds('I can go', "i can't go")).toEqual(['ok', 'wrong', 'ok'])
    expect(kinds('I can go', 'i cant go')).toEqual(['ok', 'wrong', 'ok'])
  })

  it("can't, cant, cannot và can not là một", () => {
    for (const typed of ['i cant go', 'i cannot go', 'i can not go']) expect(isFull(one("I can't go", typed))).toBe(true)
    expect(isFull(one('I can not go', "i can't go"))).toBe(true)
    expect(one("I can't go", 'i cant go').apostrophe).toBe(true)
  })

  it('bản thiếu nháy mà là từ khác thì gần đúng', () => {
    expect(kinds("It's fine", 'its fine')).toEqual(['near', 'ok'])
    expect(kinds("We're here", 'were here')).toEqual(['near', 'ok'])
    expect(one("I'm home", 'im home')).toMatchObject({ points: 2, max: 2, apostrophe: true })
  })

  it('rút gọn và từ ghép ở cả hai chiều, không gộp qua hai câu', () => {
    expect(isFull(one("It's all right.", 'it is alright'))).toBe(true)
    expect(isFull(one('It is alright.', "it's all right"))).toBe(true)
    expect(isFull(one('Every day, let us go.', "everyday let's go"))).toBe(true)
    expect(isFull(one("We won't stop.", 'we will not stop'))).toBe(true)
    expect(isFull(grade(['I like every', 'day'], 'i like everyday'))).toBe(false)
  })
})

describe('gần đúng', () => {
  it('lệch đuôi, đảo chữ và tên nhân vật', () => {
    expect(kinds('leaves', 'leave')).toEqual(['near'])
    expect(kinds('need', 'needed')).toEqual(['near'])
    expect(kinds('friend', 'freind')).toEqual(['near'])
    expect(kinds('I', 'is')).toEqual(['wrong'])
    expect(kinds('a', 'as')).toEqual(['wrong'])
    expect(kinds('Nora', 'norah', NAMES)).toEqual(['near'])
    expect(kinds('Nora', 'nola', NAMES)).toEqual(['near'])
    expect(kinds("Nora's", 'nora', NAMES)).toEqual(['near'])
    expect(kinds('Sam', 'sem', NAMES)).toEqual(['near'])
    expect(kinds('Sam', 'jim', NAMES)).toEqual(['wrong'])
  })

  it('isEndingOnly', () => {
    expect(isEndingOnly('letter', 'letters')).toBe(true)
    expect(isEndingOnly('Liked,', 'like')).toBe(true)
    expect(isEndingOnly('read', 'red')).toBe(false)
  })
})

describe('điểm', () => {
  it('nhồi từ thừa làm giảm điểm', () => {
    expect(score('You owe me lunch.', 'you really do owe me a big lunch')).toEqual([4, 8])
  })

  it('ô trống là 0, từ đệm không tính', () => {
    expect(one('You owe me lunch.', '')).toMatchObject({ points: 0, max: 4, percent: 0 })
    expect(isFull(one('Oh. Was that it?', 'was that it'))).toBe(true)
    expect(one('Was that it?', 'um was that it').marks[0]).toEqual({ kind: 'ok', typed: 'um', expected: '', line: 0 })
    expect(one('Was that it?', 'um was that it').max).toBe(3)
  })

  it('chưa trọn thì không bao giờ là 100%', () => {
    const long = Array.from({ length: 120 }, (_, i) => `word${i}`)
    const typed = [...long.slice(0, -1), 'word119x'].join(' ')
    expect(one(long.join(' '), typed).percent).toBe(99)
  })

  it('markSummary đếm theo từ', () => {
    expect(markSummary(one('We need two tickets now', 'we to tickets').marks)).toBe('2 từ thiếu, 1 gần đúng')
    expect(markSummary(one('Hi', 'hi').marks)).toBe('')
  })
})

describe('cả đoạn', () => {
  it('trọn khi chép đúng, kể cả có tên đầu dòng', () => {
    const typed = plant.lines.map((line) => `${plant.cast[line.who]}: ${line.en}`).join('\n')
    expect(isFull(grade(PLANT, typed, NAMES))).toBe(true)
    expect(grade(PLANT, '', NAMES).points).toBe(0)
  })

  it.each(PLANT.map((_, i) => i))('bỏ sót câu %i không làm lệch câu khác', (skipped) => {
    const texts = typedByLine(grade(PLANT, PLANT.filter((_, i) => i !== skipped).join(' '), NAMES), PLANT.length)
    expect(texts[skipped]).toBe('')
    gradeEach(PLANT, texts, NAMES).forEach((result, i) => expect(isFull(result)).toBe(i !== skipped))
  })

  it('hai câu liền nhau cùng từ đầu, bỏ một câu', () => {
    const lines = ['You are late.', 'You look awful.', 'You know that.']
    lines.forEach((_, skipped) => {
      const texts = typedByLine(grade(lines, lines.filter((_, i) => i !== skipped).join(' ')), 3)
      expect(texts).toEqual(lines.map((line, i) => (i === skipped ? '' : line)))
    })
  })

  const MESSY = [
    'Nora: sam im home how is my plant',
    "it's great I give it water everyday",
    'for to weeks of course I talk to it',
    'sam that plan is plastic but it look so happy.did you touch the leaf - I taught it was shy',
  ].join('\n')

  it('typedByLine giữ mọi chữ đã gõ cùng dấu câu', () => {
    const texts = typedByLine(grade(PLANT, MESSY, NAMES), PLANT.length)
    expect(texts.join(' ').trim().split(/\s+/)).toEqual(MESSY.replace('Nora: ', '').replace('happy.did', 'happy. did').split(/\s+/))
    expect(typedByLine(one('Great. I know', 'great.i know'), 1)).toEqual(['great. i know'])
  })

  it('chấm lại từng câu cho cùng số điểm', () => {
    const whole = grade(PLANT, MESSY, NAMES)
    const again = sumGrades(gradeEach(PLANT, typedByLine(whole, PLANT.length), NAMES))
    expect([again.points, again.max]).toEqual([whole.points, whole.max])
  })
})

describe('looksVietnamese', () => {
  it.each(['đi', 'Đúng', 'tôi', 'chào bạn', 'ă', 'ơi', 'mẹ', 'nghĩ', 'hỏi'])('%s', (text) => {
    expect(looksVietnamese(text)).toBe(true)
    expect(looksVietnamese(text.normalize('NFD'))).toBe(true)
  })

  it('nháy cong, gạch dài, ba chấm không tính', () => {
    expect(looksVietnamese('I’m “home” — really…')).toBe(false)
  })

  it('wordCount bỏ từ đệm', () => {
    expect(wordCount("Oh, um, I'm home.")).toBe(2)
  })
})

describe('tên người nói đầu dòng', () => {
  it('chỉ bỏ nhãn là tên nhân vật, không kể hoa thường', () => {
    const lines = ['You are late.', 'I know.']
    expect(isFull(grade(lines, 'NORA : you are late\n  sam: i know', NAMES))).toBe(true)
    expect(grade(lines, 'note: you are late\ni know', NAMES).marks.map((mark) => mark.kind)).toContain('extra')
  })

  it('tên được gọi trong câu vẫn phải chép', () => {
    expect(score('Sam, that is it.', 'that is it')).toEqual([3, 4])
  })

  it('gradeEach đánh số câu theo vị trí trong cảnh', () => {
    const results = gradeEach(['You are late.', 'I know.'], ['you', 'i know'])
    expect(results.map((result) => result.marks.every((mark, _, all) => mark.line === all[0]!.line))).toEqual([true, true])
    expect(results.map((result) => result.marks[0]!.line)).toEqual([0, 1])
  })
})
