import { describe, expect, it } from 'vitest'
import {
  duplicatePrompts,
  longestAnswerRate,
  missingIds,
  problemsOfEnglish,
  problemsOfPhrase,
  problemsOfReply,
  problemsOfVietnamese,
} from '@/modules/english/content/check'
import { findSituation, SITUATION_GROUPS, SITUATIONS } from '@/modules/english/content/situations'
import { RELEASED_SITUATION_IDS, RELEASED_SITUATION_PHRASE_IDS } from '@/modules/english/content/situations/released'
import { normalizeSentence } from '@/modules/english/domain/tiles'

const HUES = [18, 62, 112, 168, 215, 262, 305, 350]
const phrases = SITUATIONS.flatMap((situation) => situation.phrases)

describe('gói tình huống', () => {
  it('id bài và id mẫu câu không trùng, không mất id đã phát hành', () => {
    const ids = SITUATIONS.map((situation) => situation.id)
    const phraseIds = phrases.map((phrase) => phrase.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(new Set(phraseIds).size).toBe(phraseIds.length)
    expect(missingIds(RELEASED_SITUATION_IDS, ids)).toEqual([])
    expect(missingIds(RELEASED_SITUATION_PHRASE_IDS, phraseIds)).toEqual([])
    expect(duplicatePrompts(phrases)).toEqual([])
  })

  it('đủ 12 bài theo đúng thứ tự học, 60 mẫu câu không trùng chữ tiếng Anh', () => {
    expect(SITUATIONS.map((situation) => situation.id)).toEqual([
      'meeting',
      'repeat',
      'weekend',
      'coffee',
      'restaurant',
      'clothes',
      'directions',
      'ride',
      'hotel',
      'work-help',
      'phone',
      'pharmacy',
    ])
    expect(phrases).toHaveLength(60)
    expect(new Set(phrases.map((phrase) => normalizeSentence(phrase.en))).size).toBe(phrases.length)
  })

  it('id đang có đều đã ghi vào danh sách phát hành', () => {
    const ids = SITUATIONS.map((situation) => situation.id)
    const phraseIds = phrases.map((phrase) => phrase.id)
    expect(missingIds(ids, RELEASED_SITUATION_IDS)).toEqual([])
    expect(missingIds(phraseIds, RELEASED_SITUATION_PHRASE_IDS)).toEqual([])
  })

  it('các bài đứng theo thứ tự nhóm và tìm được theo id', () => {
    const order = SITUATION_GROUPS.map((group) => group.id)
    const positions = SITUATIONS.map((situation) => order.indexOf(situation.group))
    expect(positions).toEqual([...positions].sort((a, b) => a - b))
    for (const situation of SITUATIONS) expect(findSituation(situation.id)).toBe(situation)
    expect(findSituation('khong-co')).toBeUndefined()
  })

  describe.each(SITUATIONS.map((situation) => [situation.id, situation] as const))('%s', (id, situation) => {
    it('thông tin chung đúng dạng', () => {
      expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/)
      expect(SITUATION_GROUPS.map((group) => group.id)).toContain(situation.group)
      expect(HUES).toContain(situation.hue)
      expect([1, 2]).toContain(situation.level)
      const { title, goal, setting, partnerName, tip } = situation
      expect([title, goal, setting, partnerName, tip.title, tip.explain].flatMap(problemsOfVietnamese)).toEqual([])
      expect([tip.wrong, tip.right].flatMap((en) => problemsOfEnglish(en))).toEqual([])
      expect(tip.wrong).not.toBe(tip.right)
    })

    it('5 hoặc 6 lượt, chỉ lượt đầu được thiếu câu của người kia', () => {
      expect([5, 6]).toContain(situation.turns.length)
      const silent = situation.turns.flatMap((turn, index) => (turn.partner ? [] : [index]))
      expect(silent.filter((index) => index > 0)).toEqual([])
      situation.turns.forEach((turn) => {
        expect(problemsOfVietnamese(turn.cue)).toEqual([])
        expect(problemsOfReply(turn)).toEqual([])
      })
      const lines = [...situation.turns.map((turn) => turn.partner), situation.closing].flatMap((line) => line ?? [])
      expect(lines.flatMap((line) => [...problemsOfEnglish(line.en), ...problemsOfVietnamese(line.vi)])).toEqual([])
      expect(longestAnswerRate(situation.turns)).toBeLessThanOrEqual(0.5)
    })

    it('đúng 5 mẫu câu, id mang tiền tố của bài', () => {
      expect(situation.phrases).toHaveLength(5)
      for (const phrase of situation.phrases) {
        expect(phrase.id.startsWith(`${id}/`), phrase.id).toBe(true)
        expect(problemsOfPhrase(phrase)).toEqual([])
      }
    })
  })
})
