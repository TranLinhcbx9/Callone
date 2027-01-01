import { describe, expect, it, vi } from 'vitest'
import { emptyDraft } from '@/modules/places/domain/form'
import type { ListSummary, MyList, Profile } from '@/modules/places/domain/types'
import { createAccountHooks, syncAccountLists, type AccountDeps } from '@/modules/places/hooks/account'
import { createPlacesStore } from '@/modules/places/storage'
import { createModuleStorage } from '@/shared/lib/storage'

// account.ts nạp rpc.ts: không tạo client Supabase thật.
vi.mock('@/shared/lib/supabase', () => ({ supabase: { rpc: vi.fn<() => void>() } }))

const EDIT = 'quan-an-demo-token-2026a'
const VIEW = 'viewtoken-demo-000000001'
const MINE = '11111111-1111-4111-8111-111111111111'
const OTHER = '22222222-2222-4222-8222-222222222222'
const ME = '33333333-3333-4333-8333-333333333333'
const ACCOUNT = { id: ME, name: 'A', avatarUrl: null, email: null }

const mine: MyList = { id: MINE, title: 'Huế', placeCount: 2 }
const summary = (token: string): ListSummary => ({ token, id: MINE, role: 'edit', title: 'Huế', placeCount: 2 })

function setup() {
  const store = createPlacesStore({ storage: createModuleStorage('places', null), eventTarget: null })
  const api = {
    upsertProfile: vi.fn<() => Promise<Profile>>(async () => ({
      userId: OTHER,
      name: 'A',
      avatarUrl: null,
      visibility: 'public',
    })),
    myLists: vi.fn<() => Promise<MyList[]>>(async () => [mine]),
    getLists: vi.fn<(tokens: readonly string[]) => Promise<ListSummary[]>>(async () => []),
  }
  const owner = { id: ME as string | null }
  const deps: AccountDeps = { store, api, getOwnerId: () => owner.id }
  return { store, api, deps, owner }
}

describe('syncAccountLists', () => {
  it('thêm danh sách chưa có, mở bằng id và không nhắc giữ link sửa', async () => {
    const { deps, store, api } = setup()
    await syncAccountLists(deps, ME)
    expect(store.getSavedList(MINE)).toMatchObject({ role: 'edit', token: MINE, editLinkSaved: true })
    expect(store.getOwned()).toEqual([MINE])
    expect(api.getLists).not.toHaveBeenCalled()
  })

  it('link sửa còn sống thì giữ, đã chết thì thay bằng id', async () => {
    const { deps, store, api } = setup()
    store.rememberList({ listId: MINE, role: 'edit', token: EDIT, title: 'Huế' })
    api.getLists.mockResolvedValueOnce([summary(EDIT)])
    await syncAccountLists(deps, ME)
    expect(store.editTokenFor(MINE)).toBe(EDIT)
    api.getLists.mockResolvedValueOnce([])
    await syncAccountLists(deps, ME)
    expect(store.editTokenFor(MINE)).toBe(MINE)
  })

  it('mục chỉ xem được nâng thành mục sửa, link xem cất kèm', async () => {
    const { deps, store } = setup()
    store.rememberList({ listId: MINE, role: 'view', token: VIEW, title: 'Huế' })
    await syncAccountLists(deps, ME)
    expect(store.getSavedList(MINE)).toMatchObject({ role: 'edit', token: MINE, viewToken: VIEW })
  })

  it('danh sách đã xóa ở máy khác thì bỏ mục mở bằng tài khoản', async () => {
    const { deps, store, api } = setup()
    await syncAccountLists(deps, ME)
    api.myLists.mockResolvedValueOnce([])
    await syncAccountLists(deps, ME)
    expect(store.getSavedLists()).toEqual([])
  })

  it('đăng xuất giữa lúc đang hỏi thì bỏ câu trả lời', async () => {
    const { deps, store, api } = setup()
    api.myLists.mockImplementationOnce(async () => {
      store.clearAccountData()
      return [mine]
    })
    await syncAccountLists(deps, ME)
    expect(store.getSavedLists()).toEqual([])
    expect(store.getOwned()).toEqual([])
  })
})

describe('sau khi xóa dữ liệu, trong lúc app còn đang đăng xuất', () => {
  it('phiên và chủ máy vẫn là người cũ: không nạp lại, kể cả ở tab khác', async () => {
    const backend = new Map<string, string>()
    const storage = createModuleStorage('places', {
      getItem: (key) => backend.get(key) ?? null,
      setItem: (key, value) => void backend.set(key, value),
      removeItem: (key) => void backend.delete(key),
    })
    const { deps } = setup()
    const store = createPlacesStore({ storage, eventTarget: null })
    // Tab khác đã mở từ trước, bộ nhớ đệm đã nạp.
    const otherTab = createPlacesStore({ storage, eventTarget: null })
    otherTab.getSavedLists()
    await createAccountHooks({ ...deps, store }).onSignOut?.()
    await syncAccountLists({ ...deps, store }, ME)
    await syncAccountLists({ ...deps, store: otherTab }, ME)
    expect(createPlacesStore({ storage, eventTarget: null }).getSavedLists()).toEqual([])
  })

  it('đăng nhập lại thì nạp lại bình thường', async () => {
    const { deps, store } = setup()
    const hooks = createAccountHooks(deps)
    await hooks.onSignOut?.()
    await hooks.onSignedIn?.(ACCOUNT)
    expect(store.getSavedList(MINE)).not.toBeNull()
  })

  it('máy không còn là của người đó (đã đăng xuất, hay đang đổi tài khoản): bỏ câu trả lời', async () => {
    const { deps, store, owner } = setup()
    for (const id of [null, OTHER]) {
      owner.id = id
      await syncAccountLists(deps, ME)
    }
    expect(store.getSavedLists()).toEqual([])
  })
})

describe('createAccountHooks', () => {
  it('đăng xuất bỏ danh sách của tài khoản, giữ danh sách được gửi', async () => {
    const { deps, store } = setup()
    const hooks = createAccountHooks(deps)
    store.rememberList({ listId: MINE, role: 'edit', token: EDIT, title: 'Huế' })
    store.markOwned(MINE)
    store.rememberList({ listId: OTHER, role: 'view', token: VIEW, title: 'Đà Lạt' })
    expect(hooks.unsavedWarning?.()).toBeNull()
    store.setDraft(MINE, 'new', { draft: emptyDraft('Huế', '2027-01'), placeId: 'p', baseVersion: null })
    expect(hooks.unsavedWarning?.()).toContain('bản nháp')
    await hooks.onSignOut?.()
    expect(store.getSavedLists().map((list) => list.listId)).toEqual([OTHER])
    expect(store.getDraft(MINE, 'new')).toBeNull()
  })

  it('offline lúc mở app không ném lỗi', async () => {
    const { deps, api } = setup()
    api.upsertProfile.mockRejectedValueOnce(new Error('offline'))
    await expect(createAccountHooks(deps).onSignedIn?.(ACCOUNT)).resolves.toBeUndefined()
  })
})
