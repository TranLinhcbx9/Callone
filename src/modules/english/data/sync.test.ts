import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EnglishApi, RemoteEntry } from '@/modules/english/api/state'
import { createAccountStorage } from '@/modules/english/data/accountStorage'
import { createAccountHooks, createEnglishSync, PUSH_DELAY_MS, SIGN_OUT_TIMEOUT_MS } from '@/modules/english/data/sync'
import type { SyncKey } from '@/modules/english/domain/merge'
import { sameJson } from '@/modules/english/domain/merge'
import { AppError } from '@/shared/lib/errors'
import { createModuleStorage, type KeyValueStore } from '@/shared/lib/storage'

function memory(): KeyValueStore & { data: Map<string, string> } {
  const data = new Map<string, string>()
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

/** Server giả, cư xử như en_save_state trong thiết kế. */
function server() {
  const rows: Record<string, RemoteEntry> = {}
  const control = { session: 'u1' as string | null, offline: false, saves: 0 }
  const check = () => {
    if (control.offline) throw new AppError({ kind: 'network', code: 'NETWORK' })
  }
  const api: EnglishApi = {
    userId: async () => control.session,
    getState: async () => {
      check()
      return structuredClone(rows)
    },
    saveState: async (key, data, expected) => {
      check()
      control.saves++
      const row = rows[key]
      if ((row?.rev ?? 0) !== expected) {
        if (row && sameJson(row.data, data)) return row.rev
        throw new AppError({ kind: 'app', code: 'EN_CONFLICT', status: 409 })
      }
      rows[key] = { data: structuredClone(data), rev: expected + 1 }
      return expected + 1
    },
  }
  return { api, rows, control }
}

function device(api: EnglishApi, owner = 'u1') {
  const backend = memory()
  const disk = createModuleStorage('english', backend)
  const state = { owner: owner as string | null }
  const changed: SyncKey[] = []
  const sync = createEnglishSync({ api, disk, getOwner: () => state.owner, changed: (key) => changed.push(key) })
  const storage = createAccountStorage({ disk, getOwner: () => state.owner })
  return { backend, disk, state, changed, sync, storage }
}

describe('đồng bộ', () => {
  it('đăng nhập lần đầu trên máy đã có tiến độ, tài khoản cũng có: không mất bên nào', async () => {
    const remote = server()
    remote.rows.days = { data: ['2026-12-01'], rev: 4 }
    remote.rows.listen = { data: { missed: ['r'] }, rev: 1 }
    const phone = device(remote.api)
    phone.disk.set('days', ['2026-12-02'])

    await phone.sync.sync()

    expect(phone.disk.get('days', null)).toEqual(['2026-12-01', '2026-12-02'])
    expect(phone.disk.get('listen', null)).toEqual({ missed: ['r'] })
    expect(remote.rows.days).toEqual({ data: ['2026-12-01', '2026-12-02'], rev: 5 })
    expect(remote.rows.listen.rev).toBe(1)
    expect(phone.changed).toEqual(['days', 'listen'])
    expect(phone.sync.hasPending()).toBe(false)
  })

  it('lệch rev thì kéo, gộp rồi đẩy lại', async () => {
    const remote = server()
    const a = device(remote.api)
    const b = device(remote.api)
    a.disk.set('days', ['1'])
    await a.sync.sync()
    await b.sync.sync()
    b.disk.set('days', ['1', '2'])
    await b.sync.flush()

    a.disk.set('days', ['1', '3'])
    await a.sync.flush()

    expect(remote.rows.days?.data).toEqual(['1', '2', '3'])
    expect(a.disk.get('days', null)).toEqual(['1', '2', '3'])
    expect(a.sync.hasPending()).toBe(false)
  })

  it('rớt mạng thì giữ phần chờ và đẩy được khi có mạng lại', async () => {
    const remote = server()
    const phone = device(remote.api)
    phone.disk.set('days', ['1'])
    remote.control.offline = true

    await expect(phone.sync.sync()).rejects.toMatchObject({ code: 'NETWORK' })
    expect(phone.sync.hasPending()).toBe(true)
    expect(phone.disk.get('days', null)).toEqual(['1'])

    remote.control.offline = false
    await phone.sync.flush()
    expect(remote.rows.days?.data).toEqual(['1'])
    expect(phone.sync.hasPending()).toBe(false)
  })

  it('phiên của người khác hoặc đã hết hạn thì không đọc không ghi', async () => {
    const remote = server()
    remote.rows.days = { data: ['của người khác'], rev: 1 }
    const phone = device(remote.api)
    phone.disk.set('days', ['1'])

    for (const session of ['u2', null]) {
      remote.control.session = session
      await phone.sync.sync()
    }

    expect(remote.control.saves).toBe(0)
    expect(phone.disk.get('days', null)).toEqual(['1'])
    expect(phone.sync.hasPending()).toBe(true)
  })

  it('một khóa bị từ chối thì khóa khác vẫn được đẩy', async () => {
    const remote = server()
    const api: EnglishApi = {
      ...remote.api,
      saveState: (key, data, rev) =>
        key === 'progress'
          ? Promise.reject(new AppError({ kind: 'app', code: 'EN_LIMIT', status: 422 }))
          : remote.api.saveState(key, data, rev),
    }
    const phone = device(api)
    phone.disk.set('progress', {})
    phone.disk.set('days', ['1'])
    await phone.sync.flush()
    expect(remote.rows.days?.data).toEqual(['1'])
    expect(phone.sync.hasPending()).toBe(true)
  })

  it('máy không ghi được phần kéo về thì không đẩy đè lên server', async () => {
    const remote = server()
    remote.rows.days = { data: ['1'], rev: 1 }
    const full: KeyValueStore = {
      getItem: () => null,
      setItem: () => {
        throw new Error('hết chỗ')
      },
      removeItem: () => {},
    }
    const sync = createEnglishSync({
      api: remote.api,
      disk: createModuleStorage('english', full),
      getOwner: () => 'u1',
      changed: () => {},
    })
    await sync.sync()
    expect(remote.rows.days).toEqual({ data: ['1'], rev: 1 })
  })
})

describe('kho theo chủ máy', () => {
  it('chưa có chủ thì ghi vào bộ nhớ, giữ nguyên dữ liệu cũ trên máy', () => {
    const remote = server()
    const phone = device(remote.api)
    phone.disk.set('days', ['cũ'])
    phone.state.owner = null
    let writes = 0
    phone.storage.onWrite(() => writes++)

    expect(phone.storage.get('days', null)).toBeNull()
    phone.storage.set('days', ['tạm'])
    expect(phone.storage.get('days', null)).toEqual(['tạm'])
    expect(phone.disk.get('days', null)).toEqual(['cũ'])
    expect(writes).toBe(0)

    phone.state.owner = 'u1'
    expect(phone.storage.get('days', null)).toEqual(['cũ'])
    phone.storage.set('days', ['mới'])
    expect(writes).toBe(1)
  })
})

describe('việc theo tài khoản', () => {
  afterEach(() => vi.useRealTimers())

  function app(api: EnglishApi) {
    const phone = device(api)
    const view = new EventTarget()
    const page = Object.assign(new EventTarget(), { visibilityState: 'visible' as DocumentVisibilityState })
    const hooks = createAccountHooks({ sync: phone.sync, storage: phone.storage, view, page })
    return { ...phone, view, page, hooks }
  }
  const account = { id: 'u1', name: 'A', avatarUrl: null, email: null }

  it('đẩy 3 giây sau lần ghi cuối, khi ẩn app; kéo khi có mạng lại', async () => {
    vi.useFakeTimers()
    const remote = server()
    const phone = app(remote.api)
    await phone.hooks.onSignedIn!(account)

    phone.storage.set('days', ['1'])
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS - 1)
    phone.storage.set('days', ['1', '2'])
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS - 1)
    expect(remote.control.saves).toBe(0)
    await vi.advanceTimersByTimeAsync(1)
    expect(remote.rows.days?.data).toEqual(['1', '2'])

    phone.storage.set('days', ['1', '2', '3'])
    phone.page.visibilityState = 'hidden'
    phone.page.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(0)
    expect(remote.rows.days?.rev).toBe(2)

    remote.rows.listen = { data: { missed: ['x'] }, rev: 1 }
    phone.view.dispatchEvent(new Event('online'))
    await vi.advanceTimersByTimeAsync(0)
    expect(phone.disk.get('listen', null)).toEqual({ missed: ['x'] })
  })

  it('đăng xuất đẩy nốt rồi xóa mọi khóa', async () => {
    const remote = server()
    const phone = app(remote.api)
    await phone.hooks.onSignedIn!(account)
    phone.storage.set('days', ['1'])
    expect(phone.hooks.unsavedWarning!()).not.toBeNull()

    await phone.hooks.onSignOut!()

    expect(remote.rows.days?.data).toEqual(['1'])
    expect([...phone.backend.data.keys()]).toEqual([])
  })

  it('đổi tài khoản: phiên đã là người mới thì không gọi server, vẫn xóa dữ liệu người cũ', async () => {
    vi.useFakeTimers()
    const remote = server()
    const phone = app(remote.api)
    await phone.hooks.onSignedIn!(account)
    phone.storage.set('days', ['1'])
    const calls = { get: vi.spyOn(remote.api, 'getState'), save: vi.spyOn(remote.api, 'saveState') }
    remote.control.session = 'u2'

    phone.view.dispatchEvent(new Event('online'))
    phone.page.dispatchEvent(new Event('visibilitychange'))
    phone.page.visibilityState = 'hidden'
    phone.page.dispatchEvent(new Event('visibilitychange'))
    await vi.advanceTimersByTimeAsync(PUSH_DELAY_MS)
    await phone.hooks.onSignOut!()

    expect(calls.get).not.toHaveBeenCalled()
    expect(calls.save).not.toHaveBeenCalled()
    expect([...phone.backend.data.keys()]).toEqual([])
  })

  it('phiên đổi giữa chừng thì dừng, không nhận cũng không gửi', async () => {
    const remote = server()
    remote.rows.days = { data: ['của u2'], rev: 1 }
    const phone = device({
      ...remote.api,
      getState: async () => {
        remote.control.session = 'u2'
        return remote.api.getState()
      },
    })
    phone.disk.set('listen', { missed: ['a'] })
    await phone.sync.sync()
    expect(phone.disk.get('days', null)).toBeNull()
    expect(remote.control.saves).toBe(0)
  })

  it('bản gốc của người khác không được dùng', async () => {
    const remote = server()
    remote.rows.days = { data: ['2'], rev: 1 }
    const phone = device(remote.api)
    phone.disk.set('sync', { owner: 'u0', keys: { days: { data: ['1'], rev: 1 } } })
    phone.disk.set('days', ['1'])
    await phone.sync.sync()
    // Dùng nhầm bản gốc thì máy trông như không đổi và '1' bị mất.
    expect(phone.disk.get('days', null)).toEqual(['1', '2'])
  })

  it('đẩy thất bại không làm đăng xuất lỗi, không xóa được thì mới lỗi', async () => {
    const remote = server()
    remote.control.offline = true
    const phone = app(remote.api)
    phone.disk.set('days', ['1'])
    await expect(phone.hooks.onSignOut!()).resolves.toBeUndefined()

    const stuck = createAccountStorage({
      disk: { get: <T,>() => ['còn'] as T, set: () => {}, remove: () => {} },
      getOwner: () => 'u1',
    })
    expect(() => stuck.clear()).toThrow('ENGLISH_CLEAR_FAILED')
  })

  it('mạng treo thì đăng xuất vẫn xong, câu trả lời về muộn không ghi lại gì', async () => {
    vi.useFakeTimers()
    const remote = server()
    let release = () => {}
    const api: EnglishApi = {
      ...remote.api,
      saveState: () => new Promise((resolve) => (release = () => resolve(1))),
    }
    const phone = app(api)
    phone.disk.set('days', ['1'])

    const done = phone.hooks.onSignOut!()
    await vi.advanceTimersByTimeAsync(SIGN_OUT_TIMEOUT_MS)
    await done
    release()
    await vi.advanceTimersByTimeAsync(0)

    expect([...phone.backend.data.keys()]).toEqual([])
  })
})
