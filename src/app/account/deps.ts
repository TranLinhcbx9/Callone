import { modules } from '@/app/registry'
import { getOwnerId, setOwnerId } from '@/shared/lib/accountOwner'
import { authStore, signOut, type Account } from '@/shared/lib/auth'
import type { AccountHooks } from '@/shared/types/module'

export function loadHooks(): Promise<AccountHooks[]> {
  return Promise.all(modules.flatMap((module) => (module.loadAccountHooks ? [module.loadAccountHooks()] : [])))
}

/** Sự kiện 'storage' chỉ tự tới các tab khác, tab này phải tự phát để các store đọc lại. */
export function broadcast(): void {
  window.dispatchEvent(new StorageEvent('storage', { key: null }))
}

function currentAccount(): Account | null {
  const auth = authStore.getState()
  return auth.status === 'signed-in' ? auth.account : null
}

/** Phần chung của đăng nhập và đăng xuất. */
export const ownerDeps = { loadHooks, broadcast, getOwnerId, setOwnerId, signOut, currentAccount }
