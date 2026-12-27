import { describe, expect, it } from 'vitest'
import { ANSWERS } from '@/modules/english/features/speak/content'
import { hearingModeOf, readTexts } from '@/modules/english/features/speak/recognition/transcriber'
import { judgeHeard } from '@/modules/english/features/speak/recognition/verdict'

const size = ANSWERS.coffee![1]!

describe('judgeHeard', () => {
  it('trả lời khác câu mẫu mà đúng ý thì đúng', () => {
    expect(judgeHeard(['can I get a small'], size)?.verdict).toBe('match')
  })

  it('bản chắc nhất không rõ nhưng có bản khác đúng ý thì vẫn đúng', () => {
    expect(judgeHeard(['this one', 'the small one'], size)?.verdict).toBe('match')
  })

  it('bản chắc nhất lệch mà bản khác đúng thì chỉ là không chắc', () => {
    expect(judgeHeard(['a large one please', 'a small one please'], size)?.verdict).toBe('unsure')
  })

  it('không bản nào đúng và bản đầu lệch thì lệch, kèm lý do', () => {
    expect(judgeHeard(['a large one please'], size)).toMatchObject({ verdict: 'no', why: expect.any(String) })
  })

  it('không nghe ra gì thì không kết luận', () => {
    expect(judgeHeard([], size)).toBeNull()
  })
})

describe('readTexts', () => {
  it('ghép các đoạn, đoạn thiếu cách nghe thì lấy cách chắc nhất, bỏ bản trùng', () => {
    const results = [[{ transcript: 'to go' }, { transcript: 'two go' }], [{ transcript: ' please' }]]
    expect(readTexts(results)).toEqual(['to go please', 'two go please'])
    expect(readTexts([])).toEqual([])
  })
})

describe('hearingModeOf', () => {
  it('máy tính nghe được cả hai, Android chỉ khi không ghi âm, iPhone và iPad thì không', () => {
    expect(hearingModeOf(true, 'Windows NT 10.0 Chrome', 0)).toBe('both')
    expect(hearingModeOf(true, 'Linux; Android 15 Chrome', 5)).toBe('alone')
    expect(hearingModeOf(true, 'iPhone Safari', 5)).toBe('none')
    expect(hearingModeOf(true, 'Macintosh Safari', 5)).toBe('none')
    expect(hearingModeOf(false, 'Windows NT 10.0 Firefox', 0)).toBe('none')
  })
})
