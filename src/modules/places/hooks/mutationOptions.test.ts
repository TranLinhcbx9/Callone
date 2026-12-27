// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { MutationObserver, QueryClient, type MutationObserverOptions } from '@tanstack/react-query'
import { describe, expect, it, vi } from 'vitest'
import { placesKeys } from '@/modules/places/api/keys'
import { emptyDraft } from '@/modules/places/domain/form'
import { makePlace } from '@/modules/places/domain/testing/fixtures'
import type { PlaceInput, PlaceList } from '@/modules/places/domain/types'
import { createMutationOptions, type PlacesApi } from '@/modules/places/hooks/mutationOptions'
import { resumePendingCreate } from '@/modules/places/hooks/recovery'
import { NEW_PLACE_KEY, createPlacesStore } from '@/modules/places/storage'
import { AppError } from '@/shared/lib/errors'
import { createModuleStorage, type KeyValueStore } from '@/shared/lib/storage'

const T1 = 'quan-an-demo-token-2026a'
/** Token mới thứ n mà newToken giả sinh ra (24 ký tự hợp lệ). */
const minted = (n: number) => `minted-${String(n).padStart(2, '0')}-`.padEnd(24, 'x')

const list = (overrides: Partial<PlaceList> = {}): PlaceList => ({
  role: 'edit',
  id: 'list-a',
  title: 'Huế',
  viewToken: 'viewtoken-demo-000000001',
  viewVersion: 1,
  places: [makePlace()],
  ...overrides,
})

const input: PlaceInput = (() => {
  const { id: _id, mapCardOk: _card, version: _version, updatedAt: _updated, ...rest } = makePlace()
  return rest
})()

const network = () => new AppError({ kind: 'network', code: 'NETWORK', status: 0 })
const unknown = () => new AppError({ kind: 'unknown', code: 'UNKNOWN', status: 500 })
const outdated = () => new AppError({ kind: 'outdated', code: 'OUTDATED' })
const app = (code: string, detail?: unknown) => new AppError({ kind: 'app', code, detail })

function memoryBackend(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

function setup() {
  const queryClient = new QueryClient()
  const backend = memoryBackend()
  const store = createPlacesStore({
    storage: createModuleStorage('places', backend),
    now: () => 1_000,
    eventTarget: null,
  })
  const mock = () => vi.fn<(...args: any[]) => Promise<any>>()
  const api = {
    createList: mock(),
    getList: mock(),
    getLists: mock(),
    savePlace: mock(),
    deletePlace: mock(),
    setMapCard: mock(),
    renameList: mock(),
    rotateView: mock(),
    rotateEdit: mock(),
    deleteList: mock(),
  }
  let tokens = 0
  let ops = 0
  const options = createMutationOptions({
    queryClient,
    api: api as unknown as PlacesApi,
    store,
    retry: { sleep: async () => undefined, delayMs: () => 0 },
    newToken: () => minted(++tokens),
    newOpId: () => `op-${++ops}`,
  })
  /** Chạy một mutation như useMutation làm: qua MutationObserver với cấu hình thật. */
  const run = <TData, TError, TVars>(opts: MutationObserverOptions<TData, TError, TVars>, variables: TVars) =>
    new MutationObserver(queryClient, opts).mutate(variables)
  const cacheOf = (token: string) => queryClient.getQueryData<PlaceList>(placesKeys.list(token))
  /** Danh sách của mình đã lưu trên máy. */
  const own = () => store.rememberList({ listId: 'list-a', role: 'edit', token: T1, title: 'Huế' })
  return { queryClient, store, backend, api, options, run, cacheOf, own }
}

const rejected = (promise: Promise<unknown>) =>
  promise.then(
    () => {
      throw new Error('Phải lỗi')
    },
    (error: unknown) => error,
  )

describe('createList', () => {
  it('token được ghi xuống máy TRƯỚC khi gọi; xong thì lưu danh sách, đặt cache, bỏ lần đang chờ', async () => {
    const { api, options, run, store, cacheOf, backend } = setup()
    api.createList.mockImplementationOnce(async () => {
      expect(backend.data.get('callone:places:pending-create')).toContain(minted(1))
      return list()
    })
    const result = await run(options.createList, { title: '  Huế ' })
    expect(api.createList).toHaveBeenCalledWith({ title: 'Huế', token: minted(1) })
    expect(result).toEqual({ token: minted(1), list: list() })
    expect(cacheOf(minted(1))).toEqual(list())
    expect(store.editTokenFor('list-a')).toBe(minted(1))
    expect(store.getPendingCreate()).toBeNull()
  })

  it('rớt mạng thì tự gửi lại đúng token; hết lượt vẫn giữ, bấm lại dùng token đó', async () => {
    const { api, options, run, store } = setup()
    api.createList.mockRejectedValue(network())
    await rejected(run(options.createList, { title: 'Huế' }))
    expect(api.createList).toHaveBeenCalledTimes(3)
    expect(store.getPendingCreate()?.token).toBe(minted(1))

    api.createList.mockReset().mockResolvedValueOnce(list())
    await run(options.createList, { title: 'Huế' })
    expect(api.createList).toHaveBeenCalledWith({ title: 'Huế', token: minted(1) })
    expect(store.getSavedLists()).toHaveLength(1)
  })

  it('server từ chối dứt khoát thì bỏ token; lỗi lạ hay app cũ thì giữ', async () => {
    const { api, options, run, store } = setup()
    api.createList.mockRejectedValueOnce(app('PL_RATE_LIMITED'))
    await rejected(run(options.createList, { title: 'Huế' }))
    expect(store.getPendingCreate()).toBeNull()
    expect(api.createList).toHaveBeenCalledTimes(1)

    for (const error of [unknown(), outdated()]) {
      api.createList.mockRejectedValueOnce(error)
      await rejected(run(options.createList, { title: 'Huế' }))
      expect(store.getPendingCreate(), error.kind).not.toBeNull()
    }
  })

  it('đổi tên khi còn lần tạo dở: nhận lại danh sách đã tạo rồi mới tạo cái mới', async () => {
    const { api, options, run, store } = setup()
    api.createList.mockRejectedValue(network())
    await rejected(run(options.createList, { title: 'Huế' }))

    api.createList.mockReset().mockResolvedValueOnce(list({ id: 'list-b', title: 'Đà Lạt' }))
    api.getLists.mockResolvedValueOnce([
      { token: minted(1), id: 'list-a', role: 'edit', title: 'Huế', placeCount: 0 },
    ])
    await run(options.createList, { title: 'Đà Lạt' })

    expect(api.getLists).toHaveBeenCalledWith([minted(1)])
    expect(store.editTokenFor('list-a')).toBe(minted(1))
    // Token thứ 2 được sinh cho lần thử tạo đầu của "Đà Lạt".
    expect(api.createList).toHaveBeenCalledWith({ title: 'Đà Lạt', token: minted(2) })
    expect(store.editTokenFor('list-b')).toBe(minted(2))
  })

  it('đổi tên mà không hỏi được server thì không tạo gì và giữ lần dở', async () => {
    const { api, options, run, store } = setup()
    api.createList.mockRejectedValue(network())
    await rejected(run(options.createList, { title: 'Huế' }))
    api.createList.mockClear()
    api.getLists.mockRejectedValueOnce(network())
    await rejected(run(options.createList, { title: 'Đà Lạt' }))
    expect(api.createList).not.toHaveBeenCalled()
    expect(store.getPendingCreate()).toEqual({ token: minted(1), title: 'Huế' })
  })

  it('khôi phục đã nhận lại danh sách trước khi bấm lần nữa: vẫn gửi đúng token, không thành hai danh sách', async () => {
    const { api, options, run, store, queryClient } = setup()
    // Hộp "Tạo danh sách" còn mở nên giữ sổ token của những tên đã bấm.
    const attempts = new Map<string, string>()
    api.createList.mockRejectedValue(network())
    await rejected(run(options.createList, { title: 'Huế', attempts }))

    // Có mạng lại: trang hỏi server, thấy danh sách đã tạo, lưu nó và bỏ lần đang chờ trên máy.
    api.getLists.mockResolvedValueOnce([{ token: minted(1), id: 'list-a', role: 'edit', title: 'Huế', placeCount: 0 }])
    await resumePendingCreate({ api: api as unknown as PlacesApi, store })
    expect(store.getPendingCreate()).toBeNull()

    api.createList.mockReset().mockResolvedValueOnce(list())
    await run(options.createList, { title: 'Huế', attempts })
    expect(api.createList).toHaveBeenCalledWith({ title: 'Huế', token: minted(1) })
    expect(store.getSavedLists()).toHaveLength(1)
    expect(queryClient.getQueryData(placesKeys.list(minted(1)))).toEqual(list())
    // Đã biết kết quả thì thôi nhớ: lần tạo sau cùng tên là một danh sách mới.
    expect(attempts.size).toBe(0)
  })

  it('đổi tên rồi đổi lại trong cùng hộp vẫn dùng token cũ của tên đó; bị từ chối dứt khoát thì bỏ', async () => {
    const { api, options, run } = setup()
    const attempts = new Map<string, string>()
    api.createList.mockRejectedValue(network())
    await rejected(run(options.createList, { title: 'Huế', attempts }))
    api.getLists.mockResolvedValue([])
    await rejected(run(options.createList, { title: 'Đà Lạt', attempts }))
    await rejected(run(options.createList, { title: ' Huế ', attempts }))
    expect(api.createList).toHaveBeenLastCalledWith({ title: 'Huế', token: minted(1) })

    api.createList.mockReset().mockRejectedValueOnce(app('PL_RATE_LIMITED'))
    await rejected(run(options.createList, { title: 'Huế', attempts }))
    expect(attempts.has('Huế')).toBe(false)
    expect(attempts.get('Đà Lạt')).toBe(minted(2))
  })
})

describe('savePlace và deletePlace', () => {
  const variables = { token: T1, placeId: 'p1', input, expectedVersion: null }
  const draft = { draft: emptyDraft('Huế', '2026-12'), placeId: 'p1', baseVersion: null }

  it('thành công: đặt cache, nhớ thành phố, xóa bản nháp của quán đó', async () => {
    const { api, options, run, store, cacheOf } = setup()
    store.setDraft('list-a', NEW_PLACE_KEY, draft)
    api.savePlace.mockResolvedValueOnce(list())
    await run(options.savePlace, variables)
    expect(cacheOf(T1)).toEqual(list())
    expect(store.getLastCity()).toBe('Huế')
    expect(store.getDraft('list-a', NEW_PLACE_KEY)).toBeNull()
  })

  it('rớt mạng gửi lại y nguyên tham số; vẫn lỗi thì bản nháp còn', async () => {
    const { api, options, run, store } = setup()
    store.setDraft('list-a', NEW_PLACE_KEY, draft)
    api.savePlace.mockRejectedValue(network())
    await rejected(run(options.savePlace, { ...variables, expectedVersion: 2 }))
    expect(api.savePlace).toHaveBeenCalledTimes(3)
    for (const [args] of api.savePlace.mock.calls) expect(args).toEqual({ ...variables, expectedVersion: 2 })
    expect(store.getDraft('list-a', NEW_PLACE_KEY)).toEqual(draft)
  })

  it('xung đột không tự thử lại, đánh dấu cache cũ để tải lại', async () => {
    const { api, options, run, queryClient } = setup()
    queryClient.setQueryData(placesKeys.list(T1), list())
    api.savePlace.mockRejectedValueOnce(app('PL_CONFLICT', { entity: 'place', current_version: 1 }))
    await rejected(run(options.savePlace, variables))
    expect(api.savePlace).toHaveBeenCalledTimes(1)
    expect(queryClient.getQueryState(placesKeys.list(T1))?.isInvalidated).toBe(true)
  })

  it('xóa quán: gửi lại được khi rớt mạng, rồi bỏ bản nháp của quán', async () => {
    const { api, options, run, store } = setup()
    store.setDraft('list-a', 'p1', { ...draft, baseVersion: 1 })
    api.deletePlace.mockRejectedValueOnce(network()).mockResolvedValueOnce(list({ places: [] }))
    await run(options.deletePlace, { token: T1, placeId: 'p1' })
    expect(api.deletePlace).toHaveBeenCalledTimes(2)
    expect(store.getDraft('list-a', 'p1')).toBeNull()
  })

  it('các lần ghi vào cùng danh sách chạy lần lượt', async () => {
    const { api, options, run } = setup()
    const order: string[] = []
    let release: () => void = () => undefined
    api.savePlace.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          order.push('save:start')
          release = () => resolve(list())
        }),
    )
    api.deletePlace.mockImplementationOnce(async () => {
      order.push('delete:start')
      return list()
    })
    const save = run(options.savePlace, variables)
    const remove = run(options.deletePlace, { token: T1, placeId: 'p2' })
    await vi.waitFor(() => expect(order).toEqual(['save:start']))
    release()
    await Promise.all([save, remove])
    expect(order).toEqual(['save:start', 'delete:start'])
  })
})

describe('setMapCard, renameList, deleteList: không tự thử lại', () => {
  it('rớt mạng là gọi đúng một lần', async () => {
    const { api, options, run } = setup()
    api.setMapCard.mockRejectedValue(network())
    api.renameList.mockRejectedValue(network())
    api.deleteList.mockRejectedValue(network())
    await rejected(run(options.setMapCard, { token: T1, placeId: 'p1', ok: true, expectedVersion: 1 }))
    await rejected(run(options.renameList, { token: T1, title: 'x' }))
    await rejected(run(options.deleteList, { token: T1, listId: 'list-a' }))
    for (const call of [api.setMapCard, api.renameList, api.deleteList]) expect(call).toHaveBeenCalledTimes(1)
  })

  it('đổi tên cập nhật tên đã lưu trên máy', async () => {
    const { api, options, run, store, own } = setup()
    own()
    api.renameList.mockResolvedValueOnce(list({ title: 'Tên mới' }))
    await run(options.renameList, { token: T1, title: 'Tên mới' })
    expect(store.getSavedList('list-a')?.title).toBe('Tên mới')
  })

  it('xóa danh sách: bỏ khỏi máy và khỏi cache', async () => {
    const { api, options, run, store, own, queryClient, cacheOf } = setup()
    own()
    queryClient.setQueryData(placesKeys.list(T1), list())
    api.deleteList.mockResolvedValueOnce(undefined)
    await run(options.deleteList, { token: T1, listId: 'list-a' })
    expect(store.getSavedLists()).toEqual([])
    expect(cacheOf(T1)).toBeUndefined()
  })

  it('xóa lỗi thì danh sách còn trên máy', async () => {
    const { api, options, run, store, own } = setup()
    own()
    api.deleteList.mockRejectedValueOnce(app('PL_LIST_NOT_FOUND'))
    await rejected(run(options.deleteList, { token: T1, listId: 'list-a' }))
    expect(store.getSavedLists()).toHaveLength(1)
  })
})

describe('rotateView', () => {
  const variables = { token: T1, listId: 'list-a', expectedVersion: 1 }

  it('opId được ghi trước khi gọi; mất phản hồi rồi bấm lại dùng đúng opId và version', async () => {
    const { api, options, run, store, backend, cacheOf } = setup()
    api.rotateView.mockImplementation(async () => {
      expect(backend.data.get('callone:places:pending-view-rotations')).toContain('op-1')
      throw network()
    })
    await rejected(run(options.rotateView, variables))
    expect(api.rotateView).toHaveBeenCalledTimes(3)

    api.rotateView.mockReset().mockResolvedValueOnce(list({ viewVersion: 2 }))
    await run(options.rotateView, variables)
    expect(api.rotateView).toHaveBeenCalledWith({ token: T1, expectedVersion: 1, opId: 'op-1' })
    expect(store.getPendingViewRotation('list-a')).toBeNull()
    expect(cacheOf(T1)?.viewVersion).toBe(2)
  })

  it('đã thấy version mới rồi mới bấm thì là một lần đổi mới', async () => {
    const { api, options, run } = setup()
    api.rotateView.mockRejectedValue(unknown())
    await rejected(run(options.rotateView, variables))
    api.rotateView.mockReset().mockResolvedValueOnce(list({ viewVersion: 3 }))
    await run(options.rotateView, { ...variables, expectedVersion: 2 })
    expect(api.rotateView).toHaveBeenCalledWith({ token: T1, expectedVersion: 2, opId: 'op-2' })
  })

  it('bấm hai lần liền dùng chung một opId nên server chỉ đổi một lần', async () => {
    const { api, options, run } = setup()
    api.rotateView.mockResolvedValue(list({ viewVersion: 2 }))
    await Promise.all([run(options.rotateView, variables), run(options.rotateView, variables)])
    expect(api.rotateView.mock.calls.map(([args]) => args.opId)).toEqual(['op-1', 'op-1'])
  })

  it('xung đột thì bỏ lần đang chờ', async () => {
    const { api, options, run, store } = setup()
    api.rotateView.mockRejectedValueOnce(app('PL_CONFLICT', { entity: 'list', current_version: 2 }))
    await rejected(run(options.rotateView, variables))
    expect(store.getPendingViewRotation('list-a')).toBeNull()
  })
})

describe('rotateEdit', () => {
  const variables = { token: T1, listId: 'list-a' }

  it('token mới ghi trước khi gọi; thành công thì chuyển máy và cache sang token mới', async () => {
    const { api, options, run, store, own, queryClient, cacheOf, backend } = setup()
    own()
    store.markEditLinkSaved('list-a')
    queryClient.setQueryData(placesKeys.list(T1), list())
    api.rotateEdit.mockImplementationOnce(async () => {
      expect(backend.data.get('callone:places:pending-edit-rotations')).toContain(minted(1))
      // Chưa được xác nhận thì máy vẫn giữ token cũ.
      expect(store.editTokenFor('list-a')).toBe(T1)
      return list({ viewVersion: 2 })
    })

    const result = await run(options.rotateEdit, variables)

    expect(api.rotateEdit).toHaveBeenCalledWith({ token: T1, newToken: minted(1) })
    expect(result.token).toBe(minted(1))
    expect(store.getSavedList('list-a')).toMatchObject({ token: minted(1), editLinkSaved: false })
    expect(store.getPendingEditRotation('list-a')).toBeNull()
    expect(cacheOf(minted(1))?.viewVersion).toBe(2)
    expect(cacheOf(T1)).toBeUndefined()
  })

  it('mất phản hồi: giữ token mới, bấm lại gửi đúng cặp cũ', async () => {
    const { api, options, run, store, own } = setup()
    own()
    api.rotateEdit.mockRejectedValue(network())
    await rejected(run(options.rotateEdit, variables))
    expect(api.rotateEdit).toHaveBeenCalledTimes(3)
    expect(store.editTokenFor('list-a')).toBe(T1)

    api.rotateEdit.mockReset().mockResolvedValueOnce(list())
    await run(options.rotateEdit, variables)
    expect(api.rotateEdit).toHaveBeenCalledWith({ token: T1, newToken: minted(1) })
    expect(store.editTokenFor('list-a')).toBe(minted(1))
  })

  it('server từ chối dứt khoát thì bỏ token mới, máy giữ token cũ', async () => {
    const { api, options, run, store, own } = setup()
    own()
    api.rotateEdit.mockRejectedValueOnce(app('PL_INVALID', { field: 'new_token', reason: 'id_taken' }))
    await rejected(run(options.rotateEdit, variables))
    expect(store.getPendingEditRotation('list-a')).toBeNull()
    expect(store.editTokenFor('list-a')).toBe(T1)
  })

  it('bấm hai lần liền dùng chung một token mới', async () => {
    const { api, options, run, store, own } = setup()
    own()
    api.rotateEdit.mockResolvedValue(list())
    await Promise.all([run(options.rotateEdit, variables), run(options.rotateEdit, variables)])
    expect(api.rotateEdit.mock.calls.map(([args]) => args.newToken)).toEqual([minted(1), minted(1)])
    expect(store.editTokenFor('list-a')).toBe(minted(1))
  })
})
