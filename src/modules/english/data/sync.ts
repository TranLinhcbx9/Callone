/**
 * Đồng bộ tiến độ với tài khoản. Bản gốc của lần đồng bộ trước nằm ở callone:english:sync; phần chưa đẩy được là
 * phần trên máy khác bản gốc, nên rớt mạng hay đóng app không cần nhớ thêm gì. Mọi lượt chạy xếp hàng.
 * Trước mỗi lần gọi server đều so phiên đăng nhập với chủ máy: lúc đổi tài khoản, app gọi onSignOut khi phiên đã là
 * của người mới còn chủ máy vẫn là người cũ, dữ liệu người cũ không được đẩy lên người mới và ngược lại.
 */
import type { EnglishApi, RemoteEntry } from '@/modules/english/api/state'
import type { AccountStorage } from '@/modules/english/data/accountStorage'
import { hasShape, mergeKey, sameJson, SYNC_KEYS, SYNC_META_KEY, type SyncKey } from '@/modules/english/domain/merge'
import { toAppError } from '@/shared/lib/errors'
import type { ModuleStorage } from '@/shared/lib/storage'
import type { AccountHooks } from '@/shared/types/module'

export const PUSH_DELAY_MS = 3000
/** Đăng xuất không chờ mạng treo lâu hơn thế này. */
export const SIGN_OUT_TIMEOUT_MS = 5000
const MAX_ATTEMPTS = 3

export const UNSAVED_WARNING = 'Có tiến độ học tiếng Anh chưa lưu lên tài khoản. Đăng xuất bây giờ có thể mất phần đó.'

type Base = Partial<Record<SyncKey, RemoteEntry>>

export interface SyncDeps {
  api: EnglishApi
  /** localStorage thật của module, không đi qua accountStorage để việc đồng bộ không tự kích hoạt đẩy. */
  disk: ModuleStorage
  getOwner(): string | null
  /** Một khóa trên máy vừa đổi do kéo về, cho các store đọc lại. */
  changed(key: SyncKey): void
}

export interface EnglishSync {
  /** Kéo về, gộp, rồi đẩy phần chưa có trên server. */
  sync(): Promise<void>
  /** Chỉ đẩy phần chờ; lệch rev thì kéo, gộp rồi đẩy lại. */
  flush(): Promise<void>
  hasPending(): boolean
  /** Bỏ các lượt đang chờ và đang chạy: sau đó chúng không ghi gì xuống máy nữa. */
  cancel(): void
}

export function createEnglishSync({ api, disk, getOwner, changed }: SyncDeps): EnglishSync {
  let generation = 0
  let queue: Promise<unknown> = Promise.resolve()

  const local = (key: SyncKey): unknown => disk.get<unknown>(key, undefined)

  const readBase = (owner: string): Base => {
    const meta = disk.get<{ owner?: unknown; keys?: Base } | null>(SYNC_META_KEY, null)
    return meta?.owner === owner && meta.keys ? meta.keys : {}
  }

  const writeBase = (owner: string, key: SyncKey, entry: RemoteEntry | undefined) => {
    const keys = { ...readBase(owner) }
    if (entry) keys[key] = entry
    else delete keys[key]
    disk.set(SYNC_META_KEY, { owner, keys })
  }

  /** fresh: vừa bị lệch rev nên tin server; không thì bỏ qua câu trả lời cũ hơn bản tab khác vừa đồng bộ. */
  async function pull(owner: string, mine: () => Promise<boolean>, fresh: boolean): Promise<void> {
    if (!(await mine())) return
    const state = await api.getState()
    // Phiên đổi trong lúc chờ thì câu trả lời có thể là của người khác.
    if (!(await mine())) return
    for (const key of SYNC_KEYS) {
      const base = readBase(owner)[key]
      const remote = state[key]
      if (!fresh && base && remote && remote.rev < base.rev) continue
      const here = local(key)
      const merged = mergeKey(key, base?.data, here, remote?.data)
      if (merged !== undefined && !sameJson(merged, here)) {
        disk.set(key, merged)
        // Ghi không được (hết chỗ) mà vẫn dời bản gốc thì lần sau tưởng máy đã xóa phần của server.
        if (!sameJson(local(key), merged)) continue
        changed(key)
      }
      writeBase(owner, key, remote)
    }
  }

  /** Trả true nếu có khóa bị lệch rev. */
  async function push(owner: string, alive: () => boolean, mine: () => Promise<boolean>): Promise<boolean> {
    let conflict = false
    for (const key of SYNC_KEYS) {
      if (!(await mine())) return false
      const data = local(key)
      const base = readBase(owner)[key]
      if (!hasShape(key, data) || sameJson(data, base?.data)) continue
      try {
        const rev = await api.saveState(key, data, base?.rev ?? 0)
        if (alive()) writeBase(owner, key, { data, rev })
      } catch (error) {
        const { code } = toAppError(error)
        if (code === 'EN_CONFLICT') conflict = true
        // Một khóa bị từ chối vì nội dung thì các khóa khác vẫn phải được đẩy.
        else if (code !== 'EN_LIMIT' && code !== 'EN_INVALID') throw error
      }
    }
    return conflict
  }

  const run = (pullFirst: boolean): Promise<void> => {
    const started = generation
    const job = async () => {
      const owner = getOwner()
      if (owner === null) return
      const alive = () => generation === started && getOwner() === owner
      const mine = async () => alive() && (await api.userId()) === owner && alive()
      if (pullFirst) await pull(owner, mine, false)
      for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
        if (!(await push(owner, alive, mine))) return
        await pull(owner, mine, true)
      }
    }
    const result = queue.then(job)
    queue = result.catch(() => {})
    return result
  }

  return {
    sync: () => run(true),
    flush: () => run(false),
    hasPending() {
      const owner = getOwner()
      if (owner === null) return false
      const base = readBase(owner)
      return SYNC_KEYS.some((key) => {
        const data = local(key)
        return hasShape(key, data) && !sameJson(data, base[key]?.data)
      })
    },
    cancel() {
      generation++
      // Lượt đang treo không được chặn các lượt của lần đăng nhập sau.
      queue = Promise.resolve()
    },
  }
}

export interface HookDeps {
  sync: EnglishSync
  storage: Pick<AccountStorage, 'onWrite' | 'clear'>
  /** window và document; tách ra để test. */
  view: Pick<EventTarget, 'addEventListener' | 'removeEventListener'>
  page: Pick<Document, 'addEventListener' | 'removeEventListener' | 'visibilityState'>
}

export function createAccountHooks({ sync, storage, view, page }: HookDeps): AccountHooks {
  let timer: ReturnType<typeof setTimeout> | undefined
  let unwatch: (() => void) | null = null

  // Lỗi đồng bộ không báo: phần chờ vẫn nằm trên máy, lần ghi, lần có mạng hay lần mở lại sau sẽ đẩy tiếp.
  const quietly = (work: Promise<void>) => work.catch(() => {})
  const pull = () => void quietly(sync.sync())
  const push = () => {
    clearTimeout(timer)
    void quietly(sync.flush())
  }
  const onVisibility = () => (page.visibilityState === 'hidden' ? push() : pull())

  const start = () => {
    if (unwatch) return
    unwatch = storage.onWrite(() => {
      clearTimeout(timer)
      timer = setTimeout(push, PUSH_DELAY_MS)
    })
    view.addEventListener('online', pull)
    page.addEventListener('visibilitychange', onVisibility)
  }

  const stop = () => {
    clearTimeout(timer)
    unwatch?.()
    unwatch = null
    view.removeEventListener('online', pull)
    page.removeEventListener('visibilitychange', onVisibility)
  }

  return {
    async onSignedIn() {
      start()
      await quietly(sync.sync())
    },

    unsavedWarning: () => (sync.hasPending() ? UNSAVED_WARNING : null),

    async onSignOut() {
      stop()
      let timeout: ReturnType<typeof setTimeout> | undefined
      await Promise.race([
        quietly(sync.flush()),
        new Promise<void>((resolve) => {
          timeout = setTimeout(resolve, SIGN_OUT_TIMEOUT_MS)
        }),
      ])
      clearTimeout(timeout)
      sync.cancel()
      storage.clear()
    },
  }
}
