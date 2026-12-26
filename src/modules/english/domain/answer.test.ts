import { describe, expect, test } from 'vitest'
import { foldText, isCorrectAnswer, letterHint, maskExample, meaningsOverlap } from '@/modules/english/domain/answer'

describe('chấm từ gõ', () => {
  test.each([
    ['rice', 'rice'],
    ['  Rice ', 'rice'],
    ['a rice', 'rice'],
    ['The  rice.', 'rice'],
    ['to eat', 'eat'],
    ['good   morning', 'good morning'],
    ['o’clock', "o'clock"],
    ['monday', 'Monday'],
    ['a lot', 'a lot'],
  ])('gõ %j khi đáp án là %j thì đúng', (input, en) => {
    expect(isCorrectAnswer(input, en)).toBe(true)
  })

  test.each([
    ['rise', 'rice'],
    ['', 'rice'],
    ['ric', 'rice'],
    ['rice bowl', 'rice'],
    ['a', 'a lot'],
  ])('gõ %j khi đáp án là %j thì sai', (input, en) => {
    expect(isCorrectAnswer(input, en)).toBe(false)
  })
})

describe('gợi ý khi gõ', () => {
  test('đục lỗ đúng từ, không đục giữa từ khác, không phân biệt hoa thường', () => {
    expect(maskExample('I eat rice every day.', 'rice')).toBe('I eat _____ every day.')
    expect(maskExample('Rice is cheap.', 'rice')).toBe('_____ is cheap.')
    expect(maskExample('The cat is in the category.', 'cat')).toBe('The _____ is in the category.')
    expect(maskExample('Thank you very much.', 'thank you')).toBe('_____ very much.')
    expect(maskExample('Nothing here.', 'rice')).toBe('Nothing here.')
  })

  test('chữ đầu, số chữ cái và số từ', () => {
    expect(letterHint('rice')).toEqual({ first: 'r', letters: 4, words: 1 })
    expect(letterHint('get up')).toEqual({ first: 'g', letters: 5, words: 2 })
    expect(letterHint("o'clock")).toEqual({ first: 'o', letters: 6, words: 1 })
  })
})

describe('so nghĩa', () => {
  test('trùng một nghĩa là trùng, dù viết hoa hay khác thứ tự', () => {
    expect(meaningsOverlap('to, lớn', 'lớn')).toBe(true)
    expect(meaningsOverlap('Lớn', 'to; lớn')).toBe(true)
    expect(meaningsOverlap('bố (cha)', 'bố')).toBe(true)
    expect(meaningsOverlap('nhỏ', 'lớn')).toBe(false)
    expect(meaningsOverlap('cơm, gạo', 'gạo nếp')).toBe(false)
  })

  test('bỏ dấu để tìm, kể cả chữ đ', () => {
    expect(foldText('  Cơm Đường ')).toBe('com duong')
  })
})

describe('cách viết khác và chữ có dấu', () => {
  test.each([
    ['neighbour', 'neighbor'],
    ['colour', 'color'],
    ['color', 'colour'],
    ['hard-working', 'hardworking'],
    ['e-mail', 'email'],
    ['good-bye', 'goodbye'],
  ])('gõ %j khi đáp án là %j cũng đúng', (input, en) => {
    expect(isCorrectAnswer(input, en)).toBe(true)
  })

  test('gợi ý đếm cả chữ có dấu, và đục lỗ không cắt giữa chữ có dấu', () => {
    expect(letterHint('café')).toEqual({ first: 'c', letters: 4, words: 1 })
    expect(maskExample('I love café au lait.', 'café')).toBe('I love _____ au lait.')
    expect(maskExample('The café is open.', 'caf')).toBe('The café is open.')
  })
})
