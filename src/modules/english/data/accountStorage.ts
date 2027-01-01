/**
 * Nơi mọi dữ liệu học đọc ghi. Máy đã thuộc một tài khoản (getOwnerId) thì là localStorage; chưa thì là bộ nhớ,
 * tải lại trang là mất, và dữ liệu cũ đang có trên máy được giữ nguyên chờ lần đăng nhập đầu.
 * Chủ máy được hỏi lại ở mỗi lần đọc ghi, nên đăng nhập, đăng xuất không cần dựng lại store.
 */
import { SYNC_KEYS, SYNC_META_KEY } from '@/modules/english/domain/merge'
import { getOwnerId } from '@/shared/lib/accountOwner'
import { createModuleStorage, type KeyValueStore, type ModuleStorage } from '@/shared/lib/storage'

export interface AccountStorage extends ModuleStorage {
  /** Báo mỗi lần ghi vào localStorage, để đẩy lên tài khoản. */
  onWrite(listener: () => void): () => void
  /** Xóa dữ liệu học của tài khoản khỏi máy, cả bản trên đĩa lẫn trong bộ nhớ. Còn sót thì ném lỗi. */
  clear(): void
}

export interface AccountStorageOptions {
  disk?: ModuleStorage
  getOwner?: () => string | null
}

export function createAccountStorage(options: AccountStorageOptions = {}): AccountStorage {
  const disk = options.disk ?? createModuleStorage('english')
  const getOwner = options.getOwner ?? getOwnerId
  const values = new Map<string, string>()
  const backend: KeyValueStore = {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  }
  const memory = createModuleStorage('english', backend)
  const active = () => (getOwner() === null ? memory : disk)
  const listeners = new Set<() => void>()

  return {
    get: (key, fallback) => active().get(key, fallback),
    set(key, value) {
      const target = active()
      target.set(key, value)
      if (target === disk) listeners.forEach((listener) => listener())
    },
    remove: (key) => active().remove(key),
    onWrite(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    clear() {
      values.clear()
      const keys = [...SYNC_KEYS, SYNC_META_KEY]
      for (const key of keys) disk.remove(key)
      // remove không ném lỗi, mà app chỉ được đổi chủ máy khi dữ liệu người trước đã đi hết.
      if (keys.some((key) => disk.get<unknown>(key, undefined) !== undefined)) throw new Error('ENGLISH_CLEAR_FAILED')
    },
  }
}

/** Dùng chung cho storage.ts và mọi slice. */
export const accountStorage: AccountStorage = createAccountStorage()
