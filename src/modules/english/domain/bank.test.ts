import { describe, expect, test } from 'vitest'
import { maskExample } from '@/modules/english/domain/answer'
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
