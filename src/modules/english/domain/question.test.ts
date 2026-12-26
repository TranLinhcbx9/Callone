import { describe, expect, test } from 'vitest'
import { meaningsOverlap } from '@/modules/english/domain/answer'
import { BANK } from '@/modules/english/domain/bank'
import { pickOptions, quizKind } from '@/modules/english/domain/question'
import type { Word } from '@/modules/english/domain/types'
import { seededRandom } from '@/modules/english/domain/random'

const word = (id: string, vi: string, topicId = 't1'): Word => ({ id, en: id, vi, topicId })

describe('kiểu câu hỏi theo mức nhớ', () => {
  test('chọn nghĩa, chọn từ, nghe, rồi gõ', () => {
    expect([1, 2, 3, 4, 5, 6].map((box) => quizKind(box, true))).toEqual(['meaning', 'word', 'listen', 'type', 'type', 'type'])
  })

  test('máy không đọc được tiếng thì câu nghe thành câu chọn nghĩa', () => {
    expect(quizKind(3, false)).toBe('meaning')
  })
})

describe('bốn lựa chọn', () => {
  test('có đáp án, không lặp, không có nghĩa nào trùng đáp án hay trùng nhau', () => {
    const target = word('big', 'to, lớn')
    const pool = [target, word('large', 'lớn'), word('huge', 'to'), word('small', 'nhỏ'), word('tiny', 'nhỏ, bé'), word('new', 'mới'), word('old', 'cũ')]
    for (let seed = 1; seed <= 30; seed++) {
      const options = pickOptions(target, pool, seededRandom(seed))
      expect(options).toHaveLength(4)
      expect(options.map((w) => w.id)).toContain('big')
      expect(new Set(options.map((w) => w.id)).size).toBe(4)
      const clashes = options.flatMap((a) =>
        options.filter((b) => a !== b && meaningsOverlap(a.vi, b.vi)).map((b) => `${a.id}/${b.id}`),
      )
      expect(clashes).toEqual([])
    }
  })

  test('ưu tiên từ cùng chủ đề, thiếu mới lấy chủ đề khác', () => {
    const target = word('a', 'một')
    const pool = [target, word('b', 'hai'), word('c', 'ba'), word('x', 'bốn', 't2'), word('y', 'năm', 't2')]
    const ids = pickOptions(target, pool, seededRandom(7)).map((w) => w.id)
    expect(ids).toEqual(expect.arrayContaining(['a', 'b', 'c']))
  })

  test('mọi từ trong kho đều đủ bốn lựa chọn', () => {
    const rng = seededRandom(3)
    expect(BANK.filter((target) => pickOptions(target, BANK, rng).length !== 4)).toEqual([])
  })
})
