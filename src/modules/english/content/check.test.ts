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
import type { Phrase, ReplySet } from '@/modules/english/content/types'

const phrase: Phrase = { id: 'core/say-again', en: 'Could you say that again?', vi: 'Bạn nói lại được không?', cue: 'Chưa nghe kịp' }

const set = (reply: string, a: string, b: string): ReplySet => ({
  reply: { en: reply, vi: 'nghĩa' },
  wrong: [
    { en: a, why: 'sai ý' },
    { en: b, why: 'lạc đề' },
  ],
})

describe('kiểm nội dung', () => {
  it('câu tiếng Anh: nhận câu thường, bắt chữ Việt, emoji, chữ số, nháy cong, quá dài', () => {
    expect(problemsOfEnglish("I'm fine, thanks.")).toEqual([])
    for (const bad of ['', ' Hi.', 'Hi  there.', 'Chào bạn.', 'Hi \u{1F600}', 'It is 3 dollars.', 'I’m fine.', 'a'.repeat(81)]) {
      expect(problemsOfEnglish(bad), bad).not.toEqual([])
    }
    expect(problemsOfEnglish('Twelve chars', 5)).toHaveLength(1)
  })

  it('tiếng Việt: phải có chữ, không emoji', () => {
    expect(problemsOfVietnamese('Cỡ nhỏ ạ.')).toEqual([])
    expect(problemsOfVietnamese('  ')).not.toEqual([])
    expect(problemsOfVietnamese('Vui \u{1F600}')).not.toEqual([])
  })

  it('ba lựa chọn phải khác nhau sau khi thường hóa', () => {
    expect(problemsOfReply(set('To go, please.', 'For here.', 'No thanks.'))).toEqual([])
    expect(problemsOfReply(set('To go, please.', 'to go please', 'No thanks.'))).toHaveLength(1)
    expect(problemsOfReply(set('To go, please.', 'For here.', 'No thanks.'), 8)).not.toEqual([])
  })

  it('mẫu câu: id, độ dài, orders, alt', () => {
    expect(problemsOfPhrase({ ...phrase, alt: ['Sorry, what was that?'], orders: ['Could you again say that?'] })).toEqual([])
    expect(problemsOfPhrase({ ...phrase, id: 'say-again' })).toHaveLength(1)
    expect(problemsOfPhrase({ ...phrase, en: 'Say again?' })).toHaveLength(1)
    expect(problemsOfPhrase({ ...phrase, orders: ['Could you say it again?'] })).toHaveLength(1)
    expect(problemsOfPhrase({ ...phrase, alt: ['Gì cơ?'] })).not.toEqual([])
    expect(problemsOfPhrase({ ...phrase, cue: '' })).not.toEqual([])
  })

  it('trùng cả cue lẫn vi mới tính là trùng', () => {
    const same = { ...phrase, id: 'core/b', cue: 'chưa nghe KỊP.' }
    const otherCue = { ...phrase, id: 'core/c', cue: 'Đang ồn quá' }
    expect(duplicatePrompts([phrase, same, otherCue])).toEqual([['core/say-again', 'core/b']])
  })

  it('id đã phát hành mà mất', () => {
    expect(missingIds(['a', 'b'], ['b', 'c'])).toEqual(['a'])
    expect(missingIds(['a'], ['a', 'b'])).toEqual([])
  })

  it('tỉ lệ đáp án dài hơn hẳn cả hai câu sai', () => {
    expect(longestAnswerRate([set('aaaa', 'a', 'aa'), set('aaaa', 'aaaa', 'a')])).toBe(0.5)
    expect(longestAnswerRate([])).toBe(0)
  })
})
