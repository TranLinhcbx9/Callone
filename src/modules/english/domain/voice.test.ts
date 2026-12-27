import { describe, expect, test } from 'vitest'
import { pickVoice, speechMs } from '@/modules/english/domain/voice'

const voice = (name: string, lang: string, isDefault = false) => ({ name, lang, default: isDefault })

describe('chọn giọng đọc', () => {
  test('lấy giọng Mỹ đã biết là tốt, không lấy bừa giọng đầu danh sách', () => {
    expect(pickVoice([voice('Albert', 'en-US'), voice('Samantha', 'en-US')])?.name).toBe('Samantha')
    expect(pickVoice([voice('Zarvox', 'en-US'), voice('Microsoft Aria Online (Natural)', 'en-US')])?.name).toContain('Aria')
  })

  test('không có giọng quen thì dùng giọng tiếng Anh mặc định của máy, kể cả viết en_US', () => {
    expect(pickVoice([voice('Bahh', 'en-US'), voice('English United States', 'en_US', true)])?.name).toBe('English United States')
  })

  test('còn lại để trống cho máy tự chọn theo ngôn ngữ', () => {
    expect(pickVoice([voice('Albert', 'en-US'), voice('Linh', 'vi-VN', true)])).toBeUndefined()
    expect(pickVoice([])).toBeUndefined()
  })
})

describe('thời gian chờ đọc', () => {
  test('dài hơn khi câu dài hơn hoặc đọc chậm hơn', () => {
    expect(speechMs('', 0.9)).toBe(1500)
    expect(speechMs('abcdefghij', 1)).toBe(2400)
    expect(speechMs('abcdefghij', 0.5)).toBe(3300)
  })
})
