import { describe, expect, it } from 'vitest'
import { SITUATIONS } from '@/modules/english/content/situations'
import { ANSWERS } from '@/modules/english/features/speak/content'
import { problemsOfAnswers } from '@/modules/english/features/speak/content/check'
import type { TurnCases } from '@/modules/english/features/speak/content/types'
import { judge } from '@/modules/english/features/speak/domain/meaning'

const files = import.meta.glob<{ cases: readonly TurnCases[] }>('./answers/*.cases.ts', { eager: true })
const casesOf = (id: string) => files[`./answers/${id}.cases.ts`]?.cases ?? []

describe('bộ đáp của 12 bài', () => {
  it('đủ mọi bài và 71 lượt', () => {
    expect(Object.keys(ANSWERS).sort()).toEqual(SITUATIONS.map((situation) => situation.id).sort())
    expect(Object.values(ANSWERS).reduce((total, list) => total + list.length, 0)).toBe(71)
  })

  describe.each(SITUATIONS.map((situation) => [situation.id, situation] as const))('%s', (id, situation) => {
    const answers = ANSWERS[id]!
    const cases = casesOf(id)

    it('bộ đáp hợp lệ, câu được nhận vẫn match khi bỏ bước so nguyên văn', () => {
      expect(problemsOfAnswers(situation, answers)).toEqual([])
    })

    it('câu sai có sẵn không được match, trừ chỗ chỉ sai ngữ pháp', () => {
      situation.turns.forEach((turn, index) => {
        const allowed = cases[index]?.allowedWrong ?? []
        for (const { en } of turn.wrong) {
          if (allowed.some((item) => item.en === en)) continue
          expect(judge(en, answers[index]!)?.verdict, en).not.toBe('match')
        }
        for (const { en, reason } of allowed) {
          expect(turn.wrong.map((wrong) => wrong.en)).toContain(en)
          expect(reason).not.toBe('')
        }
      })
    })

    it('mỗi lượt có câu thử và ra đúng kết quả', () => {
      expect(cases).toHaveLength(situation.turns.length)
      cases.forEach((turn, index) => {
        expect(turn.match.length, `lượt ${index + 1}`).toBeGreaterThanOrEqual(3)
        expect((turn.unsure?.length ?? 0) + (turn.no?.length ?? 0), `lượt ${index + 1}`).toBeGreaterThanOrEqual(3)
        for (const verdict of ['match', 'unsure', 'no'] as const) {
          for (const sentence of turn[verdict] ?? []) {
            expect(judge(sentence, answers[index]!)?.verdict, `lượt ${index + 1}: ${sentence}`).toBe(verdict)
          }
        }
      })
    })
  })
})
