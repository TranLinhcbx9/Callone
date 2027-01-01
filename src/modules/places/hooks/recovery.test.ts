import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { placesKeys } from '@/modules/places/api/keys'
import type { ListSummary } from '@/modules/places/domain/types'
import { resumePendingCreate, resumePendingEditRotation } from '@/modules/places/hooks/recovery'
import { createPlacesStore } from '@/modules/places/storage'
import { AppError } from '@/shared/lib/errors'
import { createModuleStorage } from '@/shared/lib/storage'

const OLD = 'quan-an-demo-token-2026a'
const NEW = 'NewTokenAfterRotate_0123'

const summary = (token: string): ListSummary => ({ token, id: 'list-a', role: 'edit', title: 'Huế', placeCount: 2 })
const network = () => new AppError({ kind: 'network', code: 'NETWORK', status: 0 })

function setup() {
  const queryClient = new QueryClient()
  const store = createPlacesStore({ storage: createModuleStorage('places', null), eventTarget: null })
  const api = { getLists: vi.fn<(tokens: readonly string[]) => Promise<ListSummary[]>>() }
  const rotating = () => {
    store.rememberList({ listId: 'list-a', role: 'edit', token: OLD, title: 'Huế' })
    store.beginEditRotation('list-a', OLD, NEW)
  }
  return { queryClient, store, api, deps: { queryClient, store, api }, rotating }
}

describe('resumePendingEditRotation', () => {
  it('không có gì đang chờ thì không hỏi server', async () => {
    const { deps, api } = setup()
    expect(await resumePendingEditRotation(deps, 'list-a')).toBeNull()
    expect(api.getLists).not.toHaveBeenCalled()
  })

  it('token mới đã sống: chuyển sang nó, bỏ cache của token cũ, không tự đổi link', async () => {
    const { deps, api, store, queryClient, rotating } = setup()
    rotating()
    queryClient.setQueryData(placesKeys.list(OLD), {})
    api.getLists.mockResolvedValueOnce([summary(NEW)])
    expect(await resumePendingEditRotation(deps, 'list-a')).toBe(NEW)
    expect(api.getLists).toHaveBeenCalledWith([OLD, NEW])
    expect(store.editTokenFor('list-a')).toBe(NEW)
    expect(store.getPendingEditRotation('list-a')).toBeNull()
    expect(queryClient.getQueryData(placesKeys.list(OLD))).toBeUndefined()
  })

  it('token cũ còn sống: yêu cầu chưa tới server, giữ lần đang chờ', async () => {
    const { deps, api, store, rotating } = setup()
    rotating()
    api.getLists.mockResolvedValueOnce([summary(OLD)])
    expect(await resumePendingEditRotation(deps, 'list-a')).toBeNull()
    expect(store.editTokenFor('list-a')).toBe(OLD)
    expect(store.getPendingEditRotation('list-a')?.newToken).toBe(NEW)
  })

  it('cả hai đều chết: bỏ lần đang chờ', async () => {
    const { deps, api, store, rotating } = setup()
    rotating()
    api.getLists.mockResolvedValueOnce([])
    expect(await resumePendingEditRotation(deps, 'list-a')).toBeNull()
    expect(store.getPendingEditRotation('list-a')).toBeNull()
    expect(store.editTokenFor('list-a')).toBe(OLD)
  })

  it('rớt mạng: ném lỗi và giữ nguyên', async () => {
    const { deps, api, store, rotating } = setup()
    rotating()
    api.getLists.mockRejectedValueOnce(network())
    await expect(resumePendingEditRotation(deps, 'list-a')).rejects.toMatchObject({ kind: 'network' })
    expect(store.getPendingEditRotation('list-a')?.newToken).toBe(NEW)
  })
})

describe('resumePendingCreate', () => {
  it('server đã tạo: đưa vào danh sách của mình và bỏ lần đang chờ', async () => {
    const { deps, api, store } = setup()
    store.beginCreate({ token: NEW, title: 'Huế' })
    api.getLists.mockResolvedValueOnce([summary(NEW)])
    expect(await resumePendingCreate(deps)).toBe('list-a')
    expect(store.getSavedList('list-a')).toMatchObject({ role: 'edit', token: NEW, editLinkSaved: false })
    // Lần tạo dở có thể từ bản chưa có đăng nhập: chỉ pl_my_lists mới biết danh sách có thuộc tài khoản không.
    expect(store.getOwned()).toEqual([])
    expect(store.getPendingCreate()).toBeNull()
  })

  it('chưa tạo: giữ token để lần bấm sau gửi lại', async () => {
    const { deps, api, store } = setup()
    store.beginCreate({ token: NEW, title: 'Huế' })
    api.getLists.mockResolvedValueOnce([])
    expect(await resumePendingCreate(deps)).toBeNull()
    expect(store.getPendingCreate()?.token).toBe(NEW)
    expect(store.getSavedLists()).toEqual([])
  })

  it('không có gì đang chờ thì không hỏi', async () => {
    const { deps, api } = setup()
    expect(await resumePendingCreate(deps)).toBeNull()
    expect(api.getLists).not.toHaveBeenCalled()
  })
})
