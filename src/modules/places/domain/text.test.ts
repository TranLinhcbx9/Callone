import { describe, expect, it } from 'vitest'
import { caseKey, charLength, cleanText } from '@/modules/places/domain/text'

/** Mọi ký tự database coi là trắng (mục 3 hợp đồng Chia tiền, hợp đồng Quán ăn dùng chung định nghĩa). */
const BLANKS = [
  0x09, 0x0a, 0x0b, 0x0c, 0x0d, 0x20, 0x85, 0xa0, 0x1680, 0x2000, 0x2005, 0x200a, 0x200b, 0x200c, 0x200d, 0x2028,
  0x2029, 0x202f, 0x205f, 0x2060, 0x3000, 0xfeff,
].map((code) => String.fromCodePoint(code))

describe('cleanText', () => {
  it('cắt đúng những ký tự mà database coi là trắng ở hai đầu', () => {
    for (const blank of BLANKS) {
      expect(cleanText(`${blank}${blank}Quán A${blank}`)).toBe('Quán A')
      expect(cleanText(blank)).toBe('')
    }
  })

  it('giữ nguyên bên trong chuỗi, kể cả xuống dòng của ghi chú', () => {
    expect(cleanText('  đi sớm \n  trưa là hết  ')).toBe('đi sớm \n  trưa là hết')
    // U+00AD (dấu nối mềm) và U+200E không nằm trong danh sách trắng của database.
    const invisible = `${String.fromCodePoint(0xad)}a${String.fromCodePoint(0x200e)}`
    expect(cleanText(invisible)).toBe(invisible)
  })

  it('đưa về NFC', () => {
    expect(cleanText('Bún bò Huế'.normalize('NFD'))).toBe('Bún bò Huế'.normalize('NFC'))
  })
})

describe('charLength', () => {
  it('đếm theo ký tự như char_length của Postgres, không theo đơn vị UTF-16', () => {
    expect(charLength('abc')).toBe(3)
    expect(charLength('phở')).toBe(3)
    expect(charLength('🍜🍜')).toBe(2)
  })
})

describe('caseKey', () => {
  it('không phân biệt hoa thường và dạng dấu, nhưng vẫn phân biệt dấu', () => {
    expect(caseKey('BÚN PHỞ')).toBe(caseKey('bún phở'))
    expect(caseKey('Đặc sản'.normalize('NFD'))).toBe(caseKey('đặc sản'))
    expect(caseKey('bò')).not.toBe(caseKey('bơ'))
  })
})
