import { describe, expect, it } from 'vitest'
import { createJournalAccountHooks } from '@/modules/journal/accountHooks'
import { createJournalStore } from '@/modules/journal/storage'
import { createModuleStorage } from '@/shared/lib/storage'

function setup() {
  const data = new Map<string, string>()
  const storage = createModuleStorage('journal', {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  })
  const store = createJournalStore({ storage, now: () => 1_000, eventTarget: null })
  return { data, store, hooks: createJournalAccountHooks(store) }
}

describe('tài khoản của Nhật ký', () => {
  it('không có chữ dở thì đăng xuất không cần hỏi', () => {
    expect(setup().hooks.unsavedWarning?.()).toBeNull()
  })

  it.each([
    ['nháp đang gõ', { text: 'dở', queue: [] }],
    ['đoạn chờ lên Drive', { text: '', queue: [{ time: '07:45', text: 'a', sent: false }] }],
  ])('còn %s thì cảnh báo', (_name, draft) => {
    const { store, hooks } = setup()
    store.setDraft('2026-12-27', draft)
    expect(hooks.unsavedWarning?.()).toContain('1 ngày')
  })

  it('đăng xuất xóa phiên Google, tài khoản nhớ, nháp và mọi khóa khác của module', async () => {
    const { data, store, hooks } = setup()
    store.startSession('token', 10_000)
    store.setAccountEmail('ban@gmail.com')
    store.setDraft('2026-12-27', { text: 'dở', queue: [] })
    store.setFileId('2026-12-27', 'file-1')
    store.saveAuthRequest({ state: 's', returnTo: '/journal', saveDate: null })

    await hooks.onSignOut?.()

    expect([...data.keys()]).toEqual([])
    expect(store.getSession()).toBeNull()
    expect(store.getAccountEmail()).toBeNull()
    expect(store.getDraft('2026-12-27')).toBeNull()
    expect(store.getDraftDates()).toEqual([])
  })
})
