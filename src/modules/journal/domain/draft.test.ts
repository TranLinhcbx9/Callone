import { describe, expect, it } from 'vitest'
import { draftKept, draftSending, draftSent, draftTakenBack, draftTyped } from '@/modules/journal/domain/draft'

const waiting = { time: '07:45', text: 'Sáng nay', sent: false }
const later = { time: '12:10', text: 'Trưa', sent: false }

describe('draftTyped', () => {
  it('ô trống và không có đoạn chờ thì bỏ nháp', () => {
    expect(draftTyped({ text: 'a', queue: [] }, '')).toBeNull()
    expect(draftTyped(null, 'a')).toEqual({ text: 'a', queue: [] })
  })

  it('xóa hết chữ trong ô không đụng tới đoạn đang chờ', () => {
    expect(draftTyped({ text: 'a', queue: [waiting] }, '')).toEqual({ text: '', queue: [waiting] })
  })
})

describe('draftKept (bấm Lưu trên máy)', () => {
  it('chốt chữ trong ô thành một đoạn chờ kèm giờ, ô trống lại', () => {
    expect(draftKept({ text: '\nTrưa\n\n', queue: [waiting] }, '12:10')).toEqual({ text: '', queue: [waiting, later] })
  })

  it('ô chỉ có khoảng trắng thì không thêm đoạn nào', () => {
    const current = { text: '  \n', queue: [] }
    expect(draftKept(current, '12:10')).toBe(current)
    expect(draftKept(null, '12:10')).toBeNull()
  })
})

describe('draftTakenBack (sửa đoạn đang chờ)', () => {
  it('đưa chữ về ô trống và bỏ đoạn khỏi hàng chờ', () => {
    expect(draftTakenBack({ text: '', queue: [waiting, later] }, 0)).toEqual({ text: 'Sáng nay', queue: [later] })
  })

  it('ô đang có chữ thì giữ nguyên, để không đè mất', () => {
    const current = { text: 'đang gõ', queue: [waiting] }
    expect(draftTakenBack(current, 0)).toBe(current)
  })

  it('đoạn đã từng gửi thì không cho sửa: Drive có thể đã nhận', () => {
    const current = { text: '', queue: [{ ...waiting, sent: true }] }
    expect(draftTakenBack(current, 0)).toBe(current)
  })
})

describe('đẩy lên Drive', () => {
  it('trước khi gửi thì đánh dấu đoạn đầu hàng', () => {
    expect(draftSending({ text: 'x', queue: [waiting, later] })).toEqual({
      text: 'x',
      queue: [{ ...waiting, sent: true }, later],
    })
  })

  it('Drive nhận rồi thì bỏ đoạn đầu, giữ chữ đang gõ', () => {
    expect(draftSent({ text: 'x', queue: [waiting, later] })).toEqual({ text: 'x', queue: [later] })
    expect(draftSent({ text: 'x', queue: [waiting] })).toEqual({ text: 'x', queue: [] })
    expect(draftSent({ text: '', queue: [waiting] })).toBeNull()
  })
})
