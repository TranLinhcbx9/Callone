// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it, vi } from 'vitest'
import { emptyDraft } from '@/modules/places/domain/form'
import {
  MAX_VIEW_LISTS,
  NEW_PLACE_KEY,
  createPlacesStore,
  readDraftEntry,
  readSavedLists,
  type PlaceDraftEntry,
  type RememberInput,
} from '@/modules/places/storage'
import { createModuleStorage, type KeyValueStore } from '@/shared/lib/storage'

const EDIT = 'quan-an-demo-token-2026a'
const VIEW = 'viewtoken-demo-000000001'
const NEW = 'NewTokenAfterRotate_0123'
const NEW2 = 'SecondCandidateToken_012'
const OP = 'op-1'
const KEY = (name: string) => `callone:places:${name}`

function memoryBackend(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

/** Store dùng backend trong bộ nhớ và đồng hồ chỉ tăng khi gọi tick(). */
function setup() {
  const backend = memoryBackend()
  let time = 1_000
  const eventTarget = new EventTarget()
  const create = () =>
    createPlacesStore({ storage: createModuleStorage('places', backend), now: () => time, eventTarget })
  return { backend, store: create(), create, eventTarget, tick: () => (time += 1_000) }
}

const list = (overrides: Partial<RememberInput> = {}): RememberInput => ({
  listId: 'list-a',
  role: 'edit',
  token: EDIT,
  title: 'Quán ruột',
  ...overrides,
})

const tokenOf = (index: number) => `token-${String(index).padStart(3, '0')}-`.padEnd(24, 'x')

const entry = (overrides: Partial<PlaceDraftEntry> = {}): PlaceDraftEntry => ({
  draft: { ...emptyDraft('Huế', '2026-12'), name: 'Bún bò' },
  placeId: 'place-1',
  baseVersion: null,
  ...overrides,
})

describe('readSavedLists', () => {
  const item = { listId: 'a', role: 'view', token: VIEW, title: 'T', lastOpenedAt: 5 }

  it('bỏ mục sai hình dạng; thiếu editLinkSaved coi như chưa', () => {
    const raw = [
      item,
      { ...item, listId: '' },
      { ...item, listId: 'b', role: 'admin' },
      { ...item, listId: 'c', token: 'ngan' },
      { ...item, listId: 'd', title: 5 },
      { ...item, listId: 'e', lastOpenedAt: Number.NaN },
      null,
      'x',
    ]
    expect(readSavedLists(raw)).toEqual([{ ...item, editLinkSaved: false }])
    for (const bad of [null, {}, 'x', 5]) expect(readSavedLists(bad)).toEqual([])
  })

  it('link xem cất kèm chỉ có ở mục link sửa và phải đúng dạng token', () => {
    const edit = { ...item, role: 'edit', token: EDIT }
    expect(readSavedLists([{ ...edit, viewToken: VIEW }])[0]?.viewToken).toBe(VIEW)
    expect(readSavedLists([{ ...edit, viewToken: 'ngan' }])[0]).not.toHaveProperty('viewToken')
    expect(readSavedLists([{ ...item, viewToken: VIEW }])[0]).not.toHaveProperty('viewToken')
  })

  it('một danh sách một mục: link sửa thắng link xem, mở gần nhất đứng trước', () => {
    const raw = [
      { ...item, lastOpenedAt: 90 },
      { ...item, role: 'edit', token: EDIT, lastOpenedAt: 10 },
      { ...item, listId: 'b', lastOpenedAt: 20 },
    ]
    expect(readSavedLists(raw).map((saved) => [saved.listId, saved.role])).toEqual([
      ['b', 'view'],
      ['a', 'edit'],
    ])
  })
})

describe('rememberList', () => {
  it('lưu xuống máy và đọc lại được', () => {
    const { store, create, backend } = setup()
    expect(store.rememberList(list())).toBe('saved')
    expect(create().getSavedLists()).toEqual([{ ...list(), lastOpenedAt: 1_000, editLinkSaved: false }])
    expect(backend.data.has(KEY('lists'))).toBe(true)
    expect(store.editTokenFor('list-a')).toBe(EDIT)
    expect(store.editTokenFor('khac')).toBeNull()
  })

  it('đang giữ link sửa mà mở link xem thì vẫn giữ link sửa, không thêm mục thứ hai', () => {
    const { store, tick } = setup()
    store.rememberList(list())
    tick()
    expect(store.rememberList(list({ role: 'view', token: VIEW, title: 'Tên mới' }))).toBe('saved')
    expect(store.getSavedLists()).toHaveLength(1)
    expect(store.getSavedList('list-a')).toMatchObject({
      role: 'edit',
      token: EDIT,
      title: 'Tên mới',
      lastOpenedAt: 2_000,
    })
  })

  it('mở link xem trước rồi link sửa sau thì thành danh sách của mình', () => {
    const { store } = setup()
    store.rememberList(list({ role: 'view', token: VIEW }))
    expect(store.editTokenFor('list-a')).toBeNull()
    store.rememberList(list())
    expect(store.getSavedLists().map((saved) => [saved.role, saved.token])).toEqual([['edit', EDIT]])
  })

  it('token sai hoặc thiếu id thì không lưu', () => {
    const { store } = setup()
    expect(store.rememberList(list({ token: 'ngan' }))).toBe('invalid')
    expect(store.rememberList(list({ listId: '' }))).toBe('invalid')
    expect(store.getSavedLists()).toEqual([])
  })

  it('link xem có trần, danh sách của mình thì không bao giờ bị từ chối', () => {
    const { store } = setup()
    for (let i = 0; i < MAX_VIEW_LISTS; i++) {
      store.rememberList(list({ listId: `v${i}`, role: 'view', token: tokenOf(i) }))
    }
    expect(store.rememberList(list({ listId: 'thua', role: 'view', token: VIEW }))).toBe('full')
    expect(store.rememberList(list({ listId: 'v0', role: 'view', token: tokenOf(0) }))).toBe('saved')
    expect(store.rememberList(list())).toBe('saved')
    expect(store.editTokenFor('list-a')).toBe(EDIT)
  })

  it('đang giữ link sửa mà mở link xem: cất thêm link xem, phòng khi link sửa đã chết', () => {
    const { store, create } = setup()
    store.rememberList(list())
    store.rememberList(list({ role: 'view', token: VIEW }))
    expect(create().getSavedList('list-a')).toMatchObject({ role: 'edit', token: EDIT, viewToken: VIEW })
    expect(store.getSavedLists()).toHaveLength(1)

    // Cùng link sửa (đổi tên) thì giữ.
    store.rememberList(list({ title: 'Đổi tên' }))
    expect(store.getSavedList('list-a')?.viewToken).toBe(VIEW)
    // Link sửa khác là đã đổi cả hai link: link xem cũ đã chết.
    store.rememberList(list({ token: NEW }))
    expect(store.getSavedList('list-a')?.viewToken).toBeUndefined()

    store.rememberList(list({ role: 'view', token: VIEW }))
    store.replaceEditToken('list-a', NEW, NEW2)
    expect(create().getSavedList('list-a')).toMatchObject({ token: NEW2 })
    expect(create().getSavedList('list-a')?.viewToken).toBeUndefined()
  })

  it('nhắc giữ link còn cho tới khi đánh dấu; token đổi thì nhắc lại', () => {
    const { store } = setup()
    store.rememberList(list())
    store.markEditLinkSaved('list-a')
    store.rememberList(list({ title: 'Đổi tên' }))
    expect(store.getSavedList('list-a')?.editLinkSaved).toBe(true)
    store.rememberList(list({ token: NEW }))
    expect(store.getSavedList('list-a')?.editLinkSaved).toBe(false)
  })

  it('markEditLinkSaved không làm gì với link xem hay danh sách lạ', () => {
    const { store } = setup()
    const listener = vi.fn<() => void>()
    store.rememberList(list({ role: 'view', token: VIEW }))
    store.subscribe(listener)
    store.markEditLinkSaved('list-a')
    store.markEditLinkSaved('khac')
    expect(listener).not.toHaveBeenCalled()
  })
})

describe('forgetList', () => {
  it('bỏ cả bản nháp, thao tác đang chờ và lần tạo cùng token; danh sách khác còn nguyên', () => {
    const { store, create } = setup()
    store.rememberList(list())
    store.rememberList(list({ listId: 'list-b', token: NEW }))
    store.setDraft('list-a', NEW_PLACE_KEY, entry())
    store.setDraft('list-b', NEW_PLACE_KEY, entry())
    store.beginEditRotation('list-a', EDIT, NEW2)
    store.beginViewRotation('list-a', 1, OP)
    store.beginCreate({ token: EDIT, title: 'Quán ruột' })

    store.forgetList('list-a')

    const again = create()
    expect(again.getSavedLists().map((saved) => saved.listId)).toEqual(['list-b'])
    expect(again.getDraft('list-a', NEW_PLACE_KEY)).toBeNull()
    expect(again.getDraft('list-b', NEW_PLACE_KEY)).not.toBeNull()
    expect(again.getPendingEditRotation('list-a')).toBeNull()
    expect(again.getPendingViewRotation('list-a')).toBeNull()
    expect(again.getPendingCreate()).toBeNull()
  })
})

describe('thành phố và bản nháp', () => {
  it('nhớ thành phố lần trước', () => {
    const { store, create } = setup()
    expect(store.getLastCity()).toBeNull()
    store.setLastCity('  Đà Nẵng ')
    expect(create().getLastCity()).toBe('Đà Nẵng')
    store.setLastCity('   ')
    expect(create().getLastCity()).toBeNull()
  })

  it('bản nháp theo danh sách và khóa, giữ cùng tham chiếu cho tới khi đổi', () => {
    const { store, create } = setup()
    const draft = entry()
    store.setDraft('list-a', NEW_PLACE_KEY, draft)
    store.setDraft('list-a', 'place-9', entry({ placeId: 'place-9', baseVersion: 2 }))
    expect(store.getDraft('list-a', NEW_PLACE_KEY)).toBe(draft)
    expect(store.getDraft('list-b', NEW_PLACE_KEY)).toBeNull()
    expect(create().getDraft('list-a', NEW_PLACE_KEY)).toEqual(draft)
    expect(create().getDraft('list-a', 'place-9')?.baseVersion).toBe(2)
    store.clearDraft('list-a', NEW_PLACE_KEY)
    expect(create().getDraft('list-a', NEW_PLACE_KEY)).toBeNull()
    expect(create().getDraft('list-a', 'place-9')).not.toBeNull()
  })

  it('clearDraftsForPlace chỉ bỏ bản nháp của đúng quán trong đúng danh sách', () => {
    const { store } = setup()
    store.setDraft('list-a', NEW_PLACE_KEY, entry({ placeId: 'p2' }))
    store.setDraft('list-a', 'p1', entry({ placeId: 'p1', baseVersion: 1 }))
    store.setDraft('list-b', 'p1', entry({ placeId: 'p1', baseVersion: 1 }))
    store.clearDraftsForPlace('list-a', 'p1')
    expect(store.getDraft('list-a', 'p1')).toBeNull()
    expect(store.getDraft('list-a', NEW_PLACE_KEY)).not.toBeNull()
    expect(store.getDraft('list-b', 'p1')).not.toBeNull()
  })

  it('bản nháp đang gõ dở (tên rỗng, chữ quá dài) vẫn đọc lại được; hỏng hình dạng thì bỏ', () => {
    const typing = entry({ draft: { ...emptyDraft('', ''), note: 'x'.repeat(5_000), lat: 1, lng: null } })
    expect(readDraftEntry(typing)).toEqual(typing)
    const broken: unknown[] = [
      null,
      { ...entry(), placeId: 5 },
      { ...entry(), baseVersion: 0 },
      { ...entry(), draft: null },
      { ...entry(), draft: { ...entry().draft, name: 5 } },
      { ...entry(), draft: { ...entry().draft, status: 'x' } },
      { ...entry(), draft: { ...entry().draft, priceBand: 'x' } },
      { ...entry(), draft: { ...entry().draft, tags: [1] } },
    ]
    for (const raw of broken) expect(readDraftEntry(raw), JSON.stringify(raw)).toBeNull()
  })
})

describe('thao tác đang chờ', () => {
  it('beginCreate: ghi trước khi trả, cùng tên giữ token cũ, khác tên thay mới', () => {
    const { store, backend } = setup()
    expect(store.beginCreate({ token: EDIT, title: 'Huế' })).toEqual({ token: EDIT, title: 'Huế' })
    expect(backend.data.get(KEY('pending-create'))).toContain(EDIT)
    expect(store.beginCreate({ token: NEW, title: 'Huế' }).token).toBe(EDIT)
    expect(store.beginCreate({ token: NEW, title: 'Đà Lạt' }).token).toBe(NEW)
    store.clearPendingCreate(EDIT)
    expect(store.getPendingCreate()?.token).toBe(NEW)
    store.clearPendingCreate(NEW)
    expect(backend.data.has(KEY('pending-create'))).toBe(false)
  })

  it('beginEditRotation: cùng token cũ thì giữ token mới đã chọn, kể cả từ tab khác', () => {
    const { store, create } = setup()
    const other = create()
    other.getSavedLists()
    expect(store.beginEditRotation('list-a', EDIT, NEW).newToken).toBe(NEW)
    expect(store.beginEditRotation('list-a', EDIT, NEW2).newToken).toBe(NEW)
    // Tab kia đã đọc trạng thái trước khi tab này ghi và không nhận được sự kiện storage.
    expect(other.beginEditRotation('list-a', EDIT, NEW2).newToken).toBe(NEW)
    expect(store.beginEditRotation('list-a', NEW, NEW2).newToken).toBe(NEW2)
    store.clearPendingEditRotation('list-a', NEW)
    expect(store.getPendingEditRotation('list-a')).not.toBeNull()
    store.clearPendingEditRotation('list-a', NEW2)
    expect(store.getPendingEditRotation('list-a')).toBeNull()
  })

  it('beginEditRotation từ chối token sai hoặc trùng token cũ (lỗi lập trình)', () => {
    const { store } = setup()
    expect(() => store.beginEditRotation('list-a', EDIT, EDIT)).toThrow(RangeError)
    expect(() => store.beginEditRotation('list-a', EDIT, 'ngan')).toThrow(RangeError)
    expect(() => store.beginCreate({ token: 'ngan', title: 'x' })).toThrow(RangeError)
  })

  it('beginViewRotation: cùng version giữ opId, version khác là lần đổi mới', () => {
    const { store, create } = setup()
    expect(store.beginViewRotation('list-a', 1, 'op-1')).toEqual({ listId: 'list-a', opId: 'op-1', expectedVersion: 1 })
    expect(create().beginViewRotation('list-a', 1, 'op-2').opId).toBe('op-1')
    expect(store.beginViewRotation('list-a', 2, 'op-3').opId).toBe('op-3')
    store.clearPendingViewRotation('list-a', 'op-1')
    expect(store.getPendingViewRotation('list-a')?.opId).toBe('op-3')
    store.clearPendingViewRotation('list-a', 'op-3')
    expect(create().getPendingViewRotation('list-a')).toBeNull()
  })

  it('replaceEditToken đổi token, nhắc giữ link lại và bỏ lần đang chờ', () => {
    const { store } = setup()
    store.rememberList(list())
    store.markEditLinkSaved('list-a')
    store.beginEditRotation('list-a', EDIT, NEW)
    store.replaceEditToken('list-a', EDIT, NEW)
    expect(store.getSavedList('list-a')).toMatchObject({ token: NEW, editLinkSaved: false })
    expect(store.getPendingEditRotation('list-a')).toBeNull()
    // Gọi lại, hoặc gọi với token cũ đã không còn giữ, không làm gì.
    store.markEditLinkSaved('list-a')
    store.replaceEditToken('list-a', EDIT, NEW)
    expect(store.getSavedList('list-a')?.editLinkSaved).toBe(true)
  })
})

describe('trình duyệt và tab khác', () => {
  it('chặn ghi (không có backend) thì vẫn chạy trong phiên', () => {
    const store = createPlacesStore({ storage: createModuleStorage('places', null), eventTarget: null })
    store.rememberList(list())
    store.beginEditRotation('list-a', EDIT, NEW)
    expect(store.editTokenFor('list-a')).toBe(EDIT)
    expect(store.getPendingEditRotation('list-a')?.newToken).toBe(NEW)
  })

  it('dữ liệu rác trong máy bị bỏ, không ném lỗi', () => {
    const { backend, create } = setup()
    for (const name of ['lists', 'drafts', 'pending-create', 'pending-edit-rotations', 'last-city']) {
      backend.data.set(KEY(name), 'không phải json')
    }
    backend.data.set(KEY('pending-view-rotations'), '{"list-a":{"opId":5}}')
    const store = create()
    expect(store.getSavedLists()).toEqual([])
    expect(store.getPendingCreate()).toBeNull()
    expect(store.getPendingViewRotation('list-a')).toBeNull()
    expect(store.getLastCity()).toBeNull()
  })

  it('không còn ai nghe vẫn nhận thay đổi của tab khác: lần ghi sau không xóa mất link của tab kia', () => {
    const { store, create, eventTarget } = setup()
    // Tab này đã mở trang Quán ăn rồi rời đi: còn bộ nhớ đệm mà không còn component nào nghe.
    const stop = store.subscribe(() => undefined)
    expect(store.getSavedLists()).toEqual([])
    stop()

    create().rememberList(list({ listId: 'list-b', token: NEW }))
    eventTarget.dispatchEvent(Object.assign(new Event('storage'), { key: KEY('lists') }))

    expect(store.getSavedLists().map((saved) => saved.listId)).toEqual(['list-b'])
    store.rememberList(list())
    expect(create().getSavedLists().map((saved) => saved.listId).sort()).toEqual(['list-a', 'list-b'])
  })

  it('sự kiện storage của module thì đọc lại và báo người nghe, của module khác thì bỏ qua', () => {
    const { store, create, eventTarget } = setup()
    const listener = vi.fn<() => void>()
    const stop = store.subscribe(listener)
    const before = store.getSavedLists()
    create().rememberList(list())

    const fire = (key: string) => eventTarget.dispatchEvent(Object.assign(new Event('storage'), { key }))
    fire('callone:bill-split:recent-groups')
    expect(listener).not.toHaveBeenCalled()
    expect(store.getSavedLists()).toBe(before)

    fire(KEY('lists'))
    expect(listener).toHaveBeenCalledTimes(1)
    expect(store.getSavedLists()).toHaveLength(1)
    expect(store.getSavedLists()).toBe(store.getSavedLists())
    stop()
    fire(KEY('lists'))
    expect(listener).toHaveBeenCalledTimes(1)
  })
})

describe('mục mở bằng tài khoản', () => {
  const ID = '11111111-1111-4111-8111-111111111111'

  it('token bằng listId chỉ được nhận ở mục sửa, và đọc lại được từ máy', () => {
    const { store, create } = setup()
    expect(store.rememberList(list({ listId: ID, role: 'view', token: ID }))).toBe('invalid')
    expect(store.rememberList(list({ listId: ID, role: 'edit', token: ID }))).toBe('saved')
    expect(create().getSavedList(ID)).toMatchObject({ token: ID, editLinkSaved: true })
    expect(readSavedLists([{ listId: ID, role: 'view', token: ID, title: 'T', lastOpenedAt: 1 }])).toEqual([])
  })

  it('id đã nhận được nhớ trên máy', () => {
    const { store, create } = setup()
    store.markOwned(ID)
    store.markOwned(ID)
    expect(create().getOwned()).toEqual([ID])
  })
})
