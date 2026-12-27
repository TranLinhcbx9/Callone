import { describe, expect, test } from 'vitest'
import { pickCast, pickVoice, speechMs } from '@/modules/english/domain/voice'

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

describe('giọng cho hai nhân vật', () => {
  const local = (name: string, lang = 'en-US') => ({ ...voice(name, lang), localService: true })
  const names = (voices: Parameters<typeof pickCast>[0]) => {
    const { f, m } = pickCast(voices)
    return [f.voice?.name, f.pitch, m.voice?.name, m.pitch]
  }

  test('nhận ra một nữ một nam thì để cao độ tự nhiên, ưu tiên cùng vùng giọng', () => {
    expect(names([local('Daniel', 'en-GB'), local('Samantha')])).toEqual(['Samantha', 1, 'Daniel', 1])
    expect(names([local('Daniel', 'en-GB'), local('Microsoft Zira'), local('Microsoft David')])).toEqual([
      'Microsoft Zira', 1, 'Microsoft David', 1,
    ])
  })

  test('không rõ nam nữ hoặc chỉ một giọng thì tách bằng cao độ', () => {
    expect(names([local('English A', 'en_US'), local('English B', 'en_US')])).toEqual(['English A', 1.15, 'English B', 0.8])
    expect(names([local('English A'), local('Daniel')])).toEqual(['English A', 1.15, 'Daniel', 0.8])
    expect(names([local('Daniel')])).toEqual(['Daniel', 1.15, 'Daniel', 0.8])
    expect(names([local('Samantha')])).toEqual(['Samantha', 1.15, 'Samantha', 0.8])
  })

  test('giọng trên máy trước giọng mạng; giọng đùa và tiếng khác không bao giờ được chọn', () => {
    expect(names([voice('Microsoft Aria Online', 'en-US'), local('Samantha'), local('Daniel')])[0]).toBe('Samantha')
    expect(names([voice('Net A', 'en-US'), voice('Net B', 'en-US')])).toEqual(['Net A', 1.15, 'Net B', 0.8])
    expect(names([local('Albert'), local('Good News'), local('Linh', 'vi-VN')])).toEqual([undefined, 1.15, undefined, 0.8])
    expect(names([])).toEqual([undefined, 1.15, undefined, 0.8])
  })
})

describe('thời gian chờ đọc', () => {
  test('dài hơn khi câu dài hơn hoặc đọc chậm hơn', () => {
    expect(speechMs('', 0.9)).toBe(1500)
    expect(speechMs('abcdefghij', 1)).toBe(2400)
    expect(speechMs('abcdefghij', 0.5)).toBe(3300)
  })
})
