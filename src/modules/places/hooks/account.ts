/**
 * Việc của module theo tài khoản: app gọi qua loadAccountHooks, chạy ngoài React.
 */
import { TOKEN_PATTERN } from '@/modules/places/api/contract'
import * as rpc from '@/modules/places/api/rpc'
import type { MyList } from '@/modules/places/domain/types'
import { placesStore, type PlacesStore } from '@/modules/places/storage'
import { getOwnerId } from '@/shared/lib/accountOwner'
import type { AccountHooks } from '@/shared/types/module'

export interface AccountDeps {
  api: Pick<typeof rpc, 'upsertProfile' | 'myLists' | 'getLists'>
  store: PlacesStore
  getOwnerId: () => string | null
}

/**
 * Nạp danh sách của tài khoản vào máy. Chỉ nhận khi máy đang thuộc đúng tài khoản đó và không đăng xuất giữa chừng
 * (store còn tự chặn cho tới lần đăng nhập sau).
 */
export async function syncAccountLists({ api, store, getOwnerId }: AccountDeps, accountId: string): Promise<MyList[]> {
  const generation = store.accountGeneration()
  const lists = await api.myLists()
  const held = lists
    .map((list) => store.editTokenFor(list.id))
    .filter((token): token is string => token !== null && TOKEN_PATTERN.test(token))
  // Link sửa đang giữ có thể đã bị đổi ở máy khác. Không hỏi được thì cứ giữ, lần sau hỏi lại.
  let dead = new Set<string>()
  if (held.length > 0) {
    try {
      const alive = new Set((await api.getLists(held)).map((item) => item.token))
      dead = new Set(held.filter((token) => !alive.has(token)))
    } catch {
      // Giữ nguyên.
    }
  }
  if (generation === store.accountGeneration() && getOwnerId() === accountId) store.adoptAccountLists(lists, dead)
  return lists
}

export function createAccountHooks(deps: AccountDeps): AccountHooks {
  const { store } = deps
  return {
    async onSignedIn(account) {
      store.resumeAccount()
      try {
        await deps.api.upsertProfile()
        await syncAccountLists(deps, account.id)
      } catch {
        // Offline hoặc server lỗi: trang Quán ăn tự hỏi lại.
      }
    },

    unsavedWarning() {
      const drafted = store.getOwned().some((listId) => store.hasDrafts(listId))
      return drafted ? 'Quán ăn còn bản nháp chưa lưu, đăng xuất sẽ mất.' : null
    },

    onSignOut() {
      store.clearAccountData()
    },
  }
}

export const accountHooks: AccountHooks = createAccountHooks({ api: rpc, store: placesStore, getOwnerId })
