import { describe, expect, it } from 'vitest'
import { missingIds, problemsOfEnglish, problemsOfVietnamese } from '@/modules/english/content/check'
import { PAIRS } from '@/modules/english/features/listen/content/pairs'
import { RELEASED_PAIR_IDS } from '@/modules/english/features/listen/content/released'
import { HOMOPHONES, normalizeSentence, wordsOf } from '@/modules/english/domain/tiles'

// Một chữ hai cách đọc: máy đọc kiểu nào người học không đoán được.
const TWO_READINGS = [
  'read', 'live', 'lead', 'tear', 'wind', 'bow', 'close', 'use', 'used', 'wound',
  'minute', 'record', 'present', 'object', 'content',
]

const words = (en: string) => wordsOf(en).map((word) => word.toLowerCase())

/** Từ có ở câu này mà câu kia không có (tính cả số lần lặp). */
function onlyIn(en: string, other: string): string[] {
  const rest = words(other)
  return words(en).filter((word) => {
    const index = rest.indexOf(word)
    if (index < 0) return true
    rest.splice(index, 1)
    return false
  })
}

describe('cặp dễ nghe nhầm', () => {
  const ids = PAIRS.map((pair) => pair.id)

  it('có ít nhất 40 cặp, id đúng dạng và không trùng', () => {
    expect(PAIRS.length).toBeGreaterThanOrEqual(40)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^pair\/[a-z0-9]+(-[a-z0-9]+)*$/)
  })

  it('không mất id đã phát hành, và id mới đã được ghi vào released.ts', () => {
    expect(missingIds(RELEASED_PAIR_IDS, ids)).toEqual([])
    expect(missingIds(ids, RELEASED_PAIR_IDS)).toEqual([])
  })

  it('không câu nào dùng lại ở hai chỗ', () => {
    const sentences = PAIRS.flatMap((pair) => [pair.a.en, pair.b.en]).map(normalizeSentence)
    expect(sentences.filter((sentence, index) => sentences.indexOf(sentence) !== index)).toEqual([])
  })

  describe.each(PAIRS.map((pair) => [pair.id, pair] as const))('%s', (_id, { a, b, note }) => {
    it('chữ đúng luật soạn', () => {
      expect([a.en, b.en].flatMap((en) => problemsOfEnglish(en))).toEqual([])
      expect([a.vi, b.vi, note].flatMap(problemsOfVietnamese)).toEqual([])
      expect([...words(a.en), ...words(b.en)].filter((word) => TWO_READINGS.includes(word))).toEqual([])
    })

    it('hai câu khác nhau cả về nghĩa lẫn âm', () => {
      expect(a.vi).not.toBe(b.vi)
      // Chỉ khác ở từ đồng âm thì nghe không thể phân biệt.
      const differing = [...onlyIn(a.en, b.en), ...onlyIn(b.en, a.en)]
      expect(differing.some((word) => !HOMOPHONES.has(word))).toBe(true)
    })
  })
})
