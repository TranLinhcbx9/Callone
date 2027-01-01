import { useSyncExternalStore } from 'react'
import { getOwnerId } from '@/shared/lib/accountOwner'

/** App phát sự kiện 'storage' sau khi đăng nhập, đăng xuất; tab khác thì trình duyệt tự phát. */
function subscribe(listener: () => void): () => void {
  window.addEventListener('storage', listener)
  return () => window.removeEventListener('storage', listener)
}

/** Máy này đã thuộc một tài khoản, tức là tiến độ được lưu. */
export function useOwned(): boolean {
  return useSyncExternalStore(subscribe, () => getOwnerId() !== null)
}
