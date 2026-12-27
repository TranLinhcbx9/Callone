import { describe, expect, it } from 'vitest'
import { createJournalStore } from '@/modules/journal/storage'
import { createModuleStorage, type KeyValueStore } from '@/shared/lib/storage'

function memory(initial: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

const open = (backend: KeyValueStore, now = () => 1_000_000) =>
  createJournalStore({ storage: createModuleStorage('journal', backend), now, eventTarget: null })

describe('bản nháp', () => {
  it('còn nguyên sau khi mở lại app, kèm đoạn đang chờ lên Drive', () => {
    const backend = memory()
    const draft = { text: 'gõ dở', queue: [{ time: '07:45', text: 'Sáng nay', sent: true }] }
    open(backend).setDraft('2026-12-27', draft)
    expect(open(backend).getDraft('2026-12-27')).toEqual(draft)
    expect(open(backend).getDraftDates()).toEqual(['2026-12-27'])
  })

  it('xóa nháp thì ngày đó không còn trong danh sách', () => {
    const store = open(memory())
    store.setDraft('2026-12-27', { text: 'a', queue: [] })
    store.setDraft('2026-12-27', null)
    expect(store.getDraft('2026-12-27')).toBeNull()
    expect(store.getDraftDates()).toEqual([])
  })

  it('trả cùng một tham chiếu khi không đổi, để React không vẽ lại mãi', () => {
    const store = open(memory())
    store.setDraft('2026-12-27', { text: 'a', queue: [] })
    expect(store.getDraftDates()).toEqual(['2026-12-27'])
    expect(store.getDraft('2026-12-27')).toBe(store.getDraft('2026-12-27'))
    expect(store.getDraftDates()).toBe(store.getDraftDates())
  })

  it('ô trống nhưng còn đoạn chờ thì ngày đó vẫn tính là có nháp', () => {
    const store = open(memory())
    store.setDraft('2026-12-27', { text: '', queue: [{ time: '07:45', text: 'a', sent: false }] })
    expect(store.getDraftDates()).toEqual(['2026-12-27'])
  })

  it('gõ ở cửa sổ này không xóa nháp ngày khác mà cửa sổ kia vừa ghi', () => {
    const backend = memory()
    const mine = open(backend)
    mine.setDraft('2026-12-27', { text: 'a', queue: [] })
    open(backend).setDraft('2026-12-26', { text: 'từ cửa sổ kia', queue: [] })
    mine.setDraft('2026-12-27', { text: 'ab', queue: [] })

    expect(open(backend).getDraft('2026-12-26')).toEqual({ text: 'từ cửa sổ kia', queue: [] })
    expect(mine.getDraftDates()).toEqual(['2026-12-26', '2026-12-27'])
  })

  it('vẫn nghe tab khác khi không màn hình nào đang đăng ký', () => {
    const backend = memory()
    const eventTarget = new EventTarget()
    const mine = createJournalStore({ storage: createModuleStorage('journal', backend), eventTarget })
    expect(mine.getDraft('2026-12-27')).toBeNull()
    open(backend).setDraft('2026-12-27', { text: 'tab khác', queue: [] })
    eventTarget.dispatchEvent(Object.assign(new Event('storage'), { key: 'callone:journal:drafts' }))
    expect(mine.getDraft('2026-12-27')?.text).toBe('tab khác')
  })

  it('nhớ file của từng ngày qua lần mở lại', () => {
    const backend = memory()
    open(backend).setFileId('2026-12-27', 'abc')
    expect(open(backend).getFileId('2026-12-27')).toBe('abc')
    expect(open(backend).getFileId('2026-12-26')).toBeNull()
  })

  it('bỏ dữ liệu hỏng, giữ phần đọc được', () => {
    const backend = memory({
      'callone:journal:drafts': JSON.stringify({
        '2026-12-27': { text: 'giữ', queue: [{ time: 1 }, { time: '07:45', text: 'a' }] },
        'không-phải-ngày': { text: 'bỏ' },
        '2026-12-26': { text: 5 },
      }),
    })
    expect(open(backend).getDraftDates()).toEqual(['2026-12-27'])
    expect(open(backend).getDraft('2026-12-27')).toEqual({ text: 'giữ', queue: [{ time: '07:45', text: 'a', sent: false }] })
  })

  it('nháp kiểu cũ: đoạn đã gửi mà ô chưa đổi chuyển thành đoạn chờ, để gửi lại không ghi trùng', () => {
    const attempt = { time: '07:45', text: 'Sáng nay' }
    const backend = memory({
      'callone:journal:drafts': JSON.stringify({
        '2026-12-27': { text: 'Sáng nay', attempt },
        '2026-12-26': { text: 'đã sửa', attempt },
      }),
    })
    expect(open(backend).getDraft('2026-12-27')).toEqual({ text: '', queue: [{ ...attempt, sent: true }] })
    expect(open(backend).getDraft('2026-12-26')).toEqual({ text: 'đã sửa', queue: [] })
  })
})

describe('phiên Google', () => {
  it('hết hạn thì coi như chưa kết nối nhưng vẫn nhớ tài khoản', () => {
    let now = 1_000
    const store = open(memory(), () => now)
    store.startSession('token', 5_000)
    store.setAccountEmail('a@gmail.com')
    expect(store.getSession()).toEqual({ token: 'token', expiresAt: 5_000, email: 'a@gmail.com' })
    now = 6_000
    expect(store.getSession()).toBeNull()
    expect(store.getAccountEmail()).toBe('a@gmail.com')
  })

  it('ngắt kết nối quên tài khoản, giữ bản nháp', () => {
    const store = open(memory())
    store.startSession('token', 9_000_000)
    store.setAccountEmail('a@gmail.com')
    store.setDraft('2026-12-27', { text: 'a', queue: [] })
    store.forgetAccount()
    expect(store.getSession()).toBeNull()
    expect(store.getAccountEmail()).toBeNull()
    expect(store.getDraft('2026-12-27')).not.toBeNull()
  })

  it('mỗi lần kết nối chỉ nhận một phản hồi', () => {
    const store = open(memory())
    store.saveAuthRequest({ state: 's1', returnTo: '/journal', saveDate: '2026-12-27' })
    expect(store.takeAuthRequest()).toEqual({ state: 's1', returnTo: '/journal', saveDate: '2026-12-27' })
    expect(store.takeAuthRequest()).toBeNull()
  })

  it('cờ lưu ngay khi quay về chỉ dùng được một lần, đúng ngày', () => {
    const store = open(memory())
    store.requestSave('2026-12-27')
    expect(store.takeSaveRequest('2026-12-26')).toBe(false)
    expect(store.takeSaveRequest('2026-12-27')).toBe(true)
    expect(store.takeSaveRequest('2026-12-27')).toBe(false)
  })
})
