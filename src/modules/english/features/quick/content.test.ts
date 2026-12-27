import { describe, expect, it } from 'vitest'
import {
  longestAnswerRate,
  missingIds,
  problemsOfEnglish,
  problemsOfReply,
  problemsOfVietnamese,
} from '@/modules/english/content/check'
import { QUICK_GROUPS, QUICK_PROMPTS } from '@/modules/english/features/quick/content'
import { RELEASED_QUICK_IDS } from '@/modules/english/features/quick/released'

const ids = QUICK_PROMPTS.map((prompt) => prompt.id)

describe('câu phản xạ', () => {
  it('60 câu, id không trùng, đúng dạng, mỗi nhóm 6 câu', () => {
    expect(QUICK_PROMPTS).toHaveLength(60)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*\/[a-z0-9]+(-[a-z0-9]+)*$/)
    for (const group of QUICK_GROUPS) expect(ids.filter((id) => id.startsWith(`${group}/`)), group).toHaveLength(6)
  })

  it('id đã phát hành khớp với nội dung', () => {
    expect(missingIds(RELEASED_QUICK_IDS, ids)).toEqual([])
    expect(missingIds(ids, RELEASED_QUICK_IDS)).toEqual([])
  })

  it('chữ đúng dạng và không quá dài', () => {
    const problems = QUICK_PROMPTS.flatMap((prompt) => {
      const { id, heard, cue, wrong } = prompt
      return [
        ...problemsOfReply(prompt, 45),
        ...problemsOfEnglish(heard.en, 60),
        ...problemsOfVietnamese(heard.vi),
        ...(cue === undefined ? [] : problemsOfVietnamese(cue)),
        ...(cue !== undefined && cue.length > 40 ? ['cue quá 40 ký tự'] : []),
        ...wrong.filter(({ why }) => why.length > 90).map(({ why }) => `why quá 90 ký tự: ${why}`),
      ].map((problem) => `${id}: ${problem}`)
    })
    expect(problems).toEqual([])
  })

  it('không trùng câu đáp, không trùng câu hỏi', () => {
    expect(new Set(QUICK_PROMPTS.map((prompt) => prompt.reply.en)).size).toBe(QUICK_PROMPTS.length)
    const asked = QUICK_PROMPTS.map((prompt) => `${prompt.heard.en}\n${prompt.cue ?? ''}`)
    expect(new Set(asked).size).toBe(asked.length)
  })

  it('độ dài không lộ đáp án', () => {
    expect(longestAnswerRate(QUICK_PROMPTS)).toBeLessThanOrEqual(0.5)
    const shortest = QUICK_PROMPTS.filter((set) => set.wrong.every((wrong) => set.reply.en.length < wrong.en.length))
    expect(shortest.length).toBeLessThanOrEqual(QUICK_PROMPTS.length / 2)
  })
})

describe('câu nghe', () => {
  // "read" và "live" có hai cách đọc, giọng máy dễ đọc nhầm.
  it('không có từ máy đọc hai cách', () => {
    expect(QUICK_PROMPTS.filter((prompt) => /\b(read|live)\b/i.test(prompt.heard.en)).map((prompt) => prompt.id)).toEqual([])
  })
})
