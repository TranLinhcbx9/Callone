import { describe, expect, test } from 'vitest'
import type { Word } from '@/modules/english/domain/types'
import { checkOwnWord, searchWords, toOwnWord } from '@/modules/english/domain/words'

const words: Word[] = [
  { id: 'rice', en: 'rice', vi: 'cơm, gạo', topicId: 'food' },
  { id: 'price', en: 'price', vi: 'giá', topicId: 'shopping' },
  { id: 'book', en: 'book', vi: 'quyển sách', topicId: 'mine' },
]

describe('tìm từ', () => {
  test('theo tiếng Anh hoặc nghĩa, gõ không dấu cũng ra, từ bắt đầu đúng đứng trước', () => {
    expect(searchWords(words, 'com').map((word) => word.en)).toEqual(['rice'])
    expect(searchWords(words, 'RI').map((word) => word.en)).toEqual(['rice', 'price'])
    expect(searchWords(words, 'sach').map((word) => word.en)).toEqual(['book'])
  })

  test('chưa gõ gì thì không ra gì', () => {
    expect(searchWords(words, '   ')).toEqual([])
  })
})

describe('từ tự thêm', () => {
  test('bắt buộc từ và nghĩa', () => {
    expect(checkOwnWord({ en: ' ', vi: '' }, words)).toEqual({ en: 'Nhập từ tiếng Anh.', vi: 'Nhập nghĩa tiếng Việt.' })
  })

  test('quá dài thì báo', () => {
    expect(checkOwnWord({ en: 'a'.repeat(61), vi: 'ổn' }, words)).toEqual({ en: 'Từ dài tối đa 60 ký tự.' })
  })

  test('trùng cả từ lẫn nghĩa bị chặn, cùng từ khác nghĩa thì được', () => {
    expect(checkOwnWord({ en: 'Rice', vi: 'gạo' }, words)).toEqual({ en: 'Từ này đã có trong kho với nghĩa đó.' })
    expect(checkOwnWord({ en: 'book', vi: 'đặt chỗ' }, words)).toEqual({})
  })

  test('sửa chính nó thì không tính là trùng', () => {
    expect(checkOwnWord({ en: 'book', vi: 'quyển sách' }, words, 'book')).toEqual({})
  })

  test('cắt khoảng trắng thừa và bỏ ô không bắt buộc còn trống', () => {
    expect(toOwnWord({ en: '  deploy ', vi: ' đưa lên chạy thật ', example: '  ', exampleVi: '' }, 'id-1')).toStrictEqual({
      id: 'id-1',
      en: 'deploy',
      vi: 'đưa lên chạy thật',
      topicId: 'mine',
    })
  })
})
