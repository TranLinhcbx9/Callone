// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import { DESTINATIONS, canonicalCity, cityKey, citySuggestions } from '@/modules/places/domain/city'

describe('DESTINATIONS', () => {
  it('có các điểm đến quen gọi và không trùng nhau', () => {
    for (const city of ['Đà Nẵng', 'Hội An', 'Đà Lạt', 'Huế', 'Hà Nội', 'TP.HCM']) expect(DESTINATIONS).toContain(city)
    const keys = DESTINATIONS.map(cityKey)
    expect(new Set(keys).size).toBe(keys.length)
  })

  it('mỗi tên đã ở dạng chuẩn', () => {
    for (const city of DESTINATIONS) expect(canonicalCity(city), city).toBe(city)
  })
})

describe('canonicalCity', () => {
  it.each<[string, string]>([
    ['da nang', 'Đà Nẵng'],
    ['Đà nẵng', 'Đà Nẵng'],
    ['DANANG', 'Đà Nẵng'],
    ['ĐN', 'Đà Nẵng'],
    ['đn', 'Đà Nẵng'],
    ['Sài Gòn', 'TP.HCM'],
    ['sai gon', 'TP.HCM'],
    ['saigon', 'TP.HCM'],
    ['HCM', 'TP.HCM'],
    ['hcm', 'TP.HCM'],
    ['sg', 'TP.HCM'],
    ['tp hcm', 'TP.HCM'],
    ['Tp. HCM', 'TP.HCM'],
    ['TP. Hồ Chí Minh', 'TP.HCM'],
    ['Thành phố Hồ Chí Minh', 'TP.HCM'],
    ['hn', 'Hà Nội'],
    ['ha noi', 'Hà Nội'],
    ['dalat', 'Đà Lạt'],
    ['  hội   an ', 'Hội An'],
    ['sapa', 'Sa Pa'],
    ['Huế'.normalize('NFD'), 'Huế'],
  ])('%j thành %j', (input, expected) => {
    expect(canonicalCity(input)).toBe(expected)
  })

  it('thành phố đã dùng trong danh sách thì theo cách viết đã có', () => {
    expect(canonicalCity('bao loc', ['Bảo Lộc'])).toBe('Bảo Lộc')
    expect(canonicalCity('BANGKOK', ['Bangkok'])).toBe('Bangkok')
  })

  it('điểm đến quen gọi thắng cách viết lệch đã lỡ lưu', () => {
    expect(canonicalCity('Da Nang', ['da nang'])).toBe('Đà Nẵng')
  })

  it('thành phố lạ thì giữ chữ người dùng gõ, gộp khoảng trắng, dạng NFC', () => {
    expect(canonicalCity('  Chiang   Mai ')).toBe('Chiang Mai')
    expect(canonicalCity('Bảo Lộc'.normalize('NFD'))).toBe('Bảo Lộc'.normalize('NFC'))
    expect(canonicalCity('')).toBe('')
    expect(canonicalCity('   ')).toBe('')
    // chỉ có dấu câu thì không được coi là trùng với thứ gì
    expect(canonicalCity('...', ['?!'])).toBe('...')
  })
})

describe('cityKey', () => {
  it('các cách gọi của cùng một thành phố cho cùng khóa', () => {
    expect(cityKey('Sài Gòn')).toBe(cityKey('TP.HCM'))
    expect(cityKey('ĐN')).toBe(cityKey('Đà Nẵng'))
    expect(cityKey('Bao Loc')).toBe(cityKey('Bảo  Lộc'))
    expect(cityKey('Huế')).not.toBe(cityKey('Hà Nội'))
  })
})

describe('citySuggestions', () => {
  it('chưa gõ gì thì thành phố đã dùng đứng trước, rồi tới các điểm đến, không lặp', () => {
    const list = citySuggestions('', ['Bảo Lộc', 'Huế'])
    expect(list.slice(0, 2)).toEqual(['Bảo Lộc', 'Huế'])
    expect(list.filter((city) => city === 'Huế')).toHaveLength(1)
    expect(list).toHaveLength(DESTINATIONS.length + 1)
  })

  it('tìm không cần dấu, gõ liền hay rời đều được', () => {
    expect(citySuggestions('nang', [])).toEqual(['Đà Nẵng'])
    expect(citySuggestions('danang', [])).toEqual(['Đà Nẵng'])
    expect(citySuggestions('da', [])).toEqual(expect.arrayContaining(['Đà Nẵng', 'Đà Lạt']))
    expect(citySuggestions('bao', ['Bảo Lộc'])).toEqual(['Bảo Lộc'])
  })

  it('gõ tên gọi khác cũng ra', () => {
    expect(citySuggestions('sg', [])[0]).toBe('TP.HCM')
    expect(citySuggestions('sài g', [])[0]).toBe('TP.HCM')
    expect(citySuggestions('ho chi', [])).toContain('TP.HCM')
    expect(citySuggestions('ĐN', [])[0]).toBe('Đà Nẵng')
  })

  it('khớp từ đầu tên đứng trước khớp ở giữa', () => {
    const list = citySuggestions('ha', [])
    expect(list).toContain('Nha Trang')
    expect(list.indexOf('Hà Nội')).toBeLessThan(list.indexOf('Nha Trang'))
  })

  it('gộp cách viết khác nhau của cùng một thành phố', () => {
    expect(citySuggestions('', ['da nang', 'ĐN']).filter((city) => city === 'Đà Nẵng')).toHaveLength(1)
    expect(citySuggestions('', ['da nang', 'ĐN'])).not.toContain('da nang')
  })

  it('không khớp gì thì rỗng, giao diện tự cho nhập mới', () => {
    expect(citySuggestions('xyzzy', ['Huế'])).toEqual([])
  })
})
