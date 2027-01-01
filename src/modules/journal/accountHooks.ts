import { journalStore, type JournalStore } from '@/modules/journal/storage'
import type { AccountHooks } from '@/shared/types/module'

export function createJournalAccountHooks(store: JournalStore): AccountHooks {
  return {
    unsavedWarning() {
      const days = store.getDraftDates().length
      return days === 0 ? null : `Nhật ký còn ${days} ngày có chữ chưa lưu lên Drive, đăng xuất sẽ xóa mất.`
    },
    onSignOut: () => store.clear(),
  }
}

export const journalAccountHooks: AccountHooks = createJournalAccountHooks(journalStore)
