/** Nối đồng bộ với trình duyệt và Supabase. Chỉ được nạp lười qua englishModule.loadAccountHooks. */
import { englishApi } from '@/modules/english/api/state'
import { accountStorage } from '@/modules/english/data/accountStorage'
import { createAccountHooks, createEnglishSync } from '@/modules/english/data/sync'
import { getOwnerId } from '@/shared/lib/accountOwner'
import { createModuleStorage } from '@/shared/lib/storage'

const sync = createEnglishSync({
  api: englishApi,
  disk: createModuleStorage('english'),
  getOwner: getOwnerId,
  changed: (key) => window.dispatchEvent(new StorageEvent('storage', { key: `callone:english:${key}` })),
})

export const accountHooks = createAccountHooks({ sync, storage: accountStorage, view: window, page: document })
