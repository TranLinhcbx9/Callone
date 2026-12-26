import { describe, expect, it } from 'vitest'
import { draftSaved, draftSending, draftTyped } from '@/modules/journal/domain/draft'

const attempt = { time: '07:45', text: 'Sáng nay' }

describe('draftTyped', () => {
  it('ô trống và chưa gửi gì thì bỏ nháp', () => {
    expect(draftTyped({ text: 'a', attempt: null }, '')).toBeNull()
    expect(draftTyped(null, 'a')).toEqual({ text: 'a', attempt: null })
  })

  it('cắt hết chữ sau một lần gửi chưa rõ kết quả: vẫn nhớ đoạn đã gửi', () => {
    expect(draftTyped({ text: 'Sáng nay', attempt }, '')).toEqual({ text: '', attempt })
    expect(draftTyped({ text: '', attempt }, 'Sáng nay')).toEqual({ text: 'Sáng nay', attempt })
  })
})

describe('draftSending', () => {
  it('ô chưa đổi từ lúc bấm Lưu: giữ đúng chữ của đoạn đang gửi', () => {
    expect(draftSending({ text: 'Sáng nay\n\n', attempt: null }, 'Sáng nay\n\n', attempt)).toEqual({ text: 'Sáng nay', attempt })
  })

  it('đã gõ thêm ở nơi khác trong lúc chờ: không đè lên chữ mới', () => {
    expect(draftSending({ text: 'Sáng nay và nữa', attempt: null }, 'Sáng nay', attempt)).toEqual({
      text: 'Sáng nay và nữa',
      attempt,
    })
  })
})

describe('draftSaved', () => {
  it('ô còn đúng chữ đã lưu, hoặc đã trống: xóa nháp', () => {
    expect(draftSaved({ text: 'Sáng nay', attempt }, 'Sáng nay')).toBeNull()
    expect(draftSaved({ text: '', attempt }, 'Sáng nay')).toBeNull()
    expect(draftSaved(null, 'Sáng nay')).toBeNull()
  })

  it('ô có chữ khác: giữ lại cùng đoạn đã gửi', () => {
    const current = { text: 'Sáng nay, rồi trưa', attempt }
    expect(draftSaved(current, 'Sáng nay')).toBe(current)
  })
})
