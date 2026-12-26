import { describe, expect, test } from 'vitest'
import { maskExample, meaningsOverlap } from '@/modules/english/domain/answer'
import { BANK, TOPICS } from '@/modules/english/domain/bank'
import { OWN_TOPIC_ID } from '@/modules/english/domain/types'

describe('kho từ soạn sẵn', () => {
  test('14 chủ đề, mỗi chủ đề ít nhất 20 từ, tổng ít nhất 300', () => {
    const ids = TOPICS.map((topic) => topic.id)
    expect(new Set(ids).size).toBe(14)
    expect(ids).not.toContain(OWN_TOPIC_ID)
    for (const topic of TOPICS) {
      expect(BANK.filter((word) => word.topicId === topic.id).length, topic.title).toBeGreaterThanOrEqual(20)
    }
    expect(BANK.length).toBeGreaterThanOrEqual(300)
    expect(BANK.filter((word) => !ids.includes(word.topicId))).toEqual([])
  })

  test('id là chính từ tiếng Anh viết thường và không từ nào lặp', () => {
    const ids = BANK.map((word) => word.id)
    expect(ids).toEqual(BANK.map((word) => word.en.toLowerCase()))
    expect(ids.filter((id, index) => ids.indexOf(id) !== index)).toEqual([])
  })

  test('từ nào cũng có nghĩa, bản dịch, và câu ví dụ chứa đúng từ đó', () => {
    const broken = BANK.filter(
      (word) => !word.vi.trim() || !word.exampleVi?.trim() || !word.example || !maskExample(word.example, word.en).includes('_____'),
    ).map((word) => word.en)
    expect(broken).toEqual([])
  })
})

describe('câu hỏi không mập mờ', () => {
  test('các cặp dễ lẫn không bao giờ đứng cạnh nhau làm lựa chọn', () => {
    const meaning = (id: string) => BANK.find((word) => word.id === id)!.vi
    const pairs: [string, string][] = [
      ['excuse me', 'sorry'],
      ['boy', 'son'],
      ['girl', 'daughter'],
      ['street', 'road'],
      ['work', 'job'],
      ['nervous', 'worried'],
      ['soon', 'early'],
      ['learn', 'study'],
      ['rain', 'rainy'],
      ['tell', 'say'],
    ]
    expect(pairs.filter(([a, b]) => !meaningsOverlap(meaning(a), meaning(b)))).toEqual([])
  })

  test('nghĩa và bản dịch không để lộ từ tiếng Anh ở câu gõ từ', () => {
    const shows = (text: string, en: string) => maskExample(text, en) !== text
    expect(BANK.filter((word) => shows(word.vi, word.en) || shows(word.exampleVi!, word.en)).map((word) => word.en)).toEqual([])
  })
})
