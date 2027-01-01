/**
 * Một phần dữ liệu trên máy, khóa riêng (callone:english:<khóa>), cùng cách cư xử với storage.ts: đọc lại bản trong
 * máy trước khi sửa để không đè phần tab khác vừa ghi, trả cùng tham chiếu khi không đổi, và vẫn chạy bằng bản trong
 * bộ nhớ khi trình duyệt chặn lưu.
 */
import { accountStorage } from '@/modules/english/data/accountStorage'
import type { ModuleStorage } from '@/shared/lib/storage'

export interface Slice<T> {
  /** Cùng tham chiếu khi không đổi. */
  get(): T
  /** Đọc lại bản trong máy trước khi sửa. Trả đúng `current` là không đổi gì. */
  update(change: (current: T) => T): void
  subscribe(listener: () => void): () => void
}

export interface SliceOptions {
  storage?: ModuleStorage
  /** Nơi nghe sự kiện 'storage' từ tab khác. Mặc định là window nếu có. */
  eventTarget?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null
}

/** `read` phải nhận mọi thứ, kể cả null, và không ném lỗi. */
export function createSlice<T>(key: string, read: (raw: unknown) => T, options: SliceOptions = {}): Slice<T> {
  const storage = options.storage ?? accountStorage
  const eventTarget =
    options.eventTarget === undefined ? (typeof window === 'undefined' ? null : window) : options.eventTarget

  let cached: { value: T } | null = null
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  const get = (): T => {
    cached ??= { value: read(storage.get<unknown>(key, null)) }
    return cached.value
  }

  // Nghe suốt đời slice: nếu chỉ nghe khi có màn hình đăng ký thì bản nhớ cũ đi mà không hay.
  eventTarget?.addEventListener('storage', (event) => {
    const changed = (event as StorageEvent).key
    // Đổi chủ máy ở tab khác thì kho đang đọc cũng đổi.
    if (typeof changed === 'string' && changed !== `callone:english:${key}` && changed !== 'callone:account:owner') return
    cached = null
    notify()
  })

  return {
    get,

    update(change) {
      const stored = storage.get<unknown>(key, null)
      const latest = stored === null ? get() : read(stored)
      const next = change(latest)
      if (next === latest) return
      cached = { value: next }
      storage.set(key, next)
      notify()
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
