import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { toast } from 'sonner'
import { listEntries, readDay, saveEntry, type DayEntry, type KnownFiles } from '@/modules/journal/api/entries'
import { connectGoogle, google } from '@/modules/journal/api/google'
import { journalKeys } from '@/modules/journal/api/keys'
import { draftKept, draftSending, draftSent } from '@/modules/journal/domain/draft'
import { timeLabel } from '@/modules/journal/domain/entry'
import { useAccountEmail, useSession } from '@/modules/journal/hooks/useJournalStore'
import { journalStore } from '@/modules/journal/storage'

const knownFiles: KnownFiles = {
  get: (date) => journalStore.getFileId(date),
  set: (date, id) => journalStore.setFileId(date, id),
}

/**
 * Email hiện trên menu tài khoản. Đang kết nối thì chỉ hiện email Google vừa xác nhận, không hiện email của lần
 * trước. Mỗi lần có token mới thì hỏi lại một lần, khác tài khoản cũ thì báo.
 */
export function useAccount(): string | null {
  const session = useSession()
  const last = useAccountEmail()
  useQuery({
    queryKey: journalKeys.account(),
    queryFn: async () => {
      const email = await google.drive.getAccountEmail()
      if (!email) return email
      const previous = journalStore.getAccountEmail()
      journalStore.setAccountEmail(email)
      if (previous && previous !== email) {
        toast.warning(`Bạn vừa kết nối tài khoản khác. Nhật ký giờ lưu vào Drive của ${email}.`, { duration: 10_000 })
      }
      return email
    },
    enabled: session !== null && session.email === null,
  })
  if (!session) return last
  return session.email ?? 'tài khoản vừa kết nối'
}

/** Sang trang đăng nhập Google. Đang mất mạng thì ở lại, không thì chỉ thấy trang lỗi của trình duyệt. */
export function useConnect(): (returnTo: string, saveDate: string | null) => void {
  return useCallback((returnTo, saveDate) => {
    if (!navigator.onLine) {
      toast.error('Không có mạng. Chữ của bạn vẫn còn, thử lại khi có mạng.')
      return
    }
    connectGoogle({ returnTo, saveDate })
  }, [])
}

export function useDisconnect(): () => void {
  const queryClient = useQueryClient()
  return useCallback(() => {
    journalStore.forgetAccount()
    queryClient.removeQueries({ queryKey: journalKeys.all })
  }, [queryClient])
}

export function useDay(date: string) {
  const connected = useSession() !== null
  return useQuery({
    queryKey: journalKeys.day(date),
    queryFn: () => readDay(google, date, knownFiles),
    enabled: connected,
  })
}

export function useEntries() {
  const connected = useSession() !== null
  return useQuery({ queryKey: journalKeys.entries(), queryFn: () => listEntries(google), enabled: connected })
}

/** Cất chữ trong ô thành một đoạn chờ, chỉ trên máy. */
export function keepDraft(date: string): void {
  journalStore.setDraft(date, draftKept(journalStore.getDraft(date), timeLabel(date, new Date())))
}

/**
 * Đẩy mọi đoạn đang chờ của một ngày lên Drive, lần lượt. Chữ còn trong ô được cất thành đoạn cuối trước đã. Đoạn
 * nào chỉ bị xóa khỏi máy sau khi Drive đã nhận đoạn đó.
 */
export function useSaveEntry(date: string) {
  const queryClient = useQueryClient()
  const dayKey = journalKeys.day(date)
  const mutationKey = journalKeys.save(date)
  const mutation = useMutation({
    mutationKey,
    // Lưu lần lượt, kể cả khác ngày: hai lần lưu đầu tiên chạy song song sẽ tạo hai bộ thư mục.
    scope: { id: 'journal-save' },
    mutationFn: async () => {
      keepDraft(date)
      let entry: DayEntry | null = null
      for (let block = journalStore.getDraft(date)?.queue[0]; block; block = journalStore.getDraft(date)?.queue[0]) {
        entry = await saveEntry(
          google,
          { date, block },
          () => {
            const draft = journalStore.getDraft(date)
            if (draft) journalStore.setDraft(date, draftSending(draft))
          },
          knownFiles,
        )
        const draft = journalStore.getDraft(date)
        if (draft) journalStore.setDraft(date, draftSent(draft))
      }
      return entry
    },
    onMutate: () => queryClient.cancelQueries({ queryKey: dayKey }),
    onSuccess: async (entry) => {
      if (!entry) return
      // Lần tải bài chạy trong lúc đang lưu có thể trả bản cũ: hủy nó trước khi đặt bản mới.
      await queryClient.cancelQueries({ queryKey: dayKey })
      queryClient.setQueryData(dayKey, entry)
      void queryClient.invalidateQueries({ queryKey: journalKeys.entries() })
      toast.success('Đã lưu vào Drive')
    },
    // onMutate đã hủy lần tải bài của ngày này: lưu hỏng thì tải lại, không thì màn hình chờ mãi.
    onError: () => void queryClient.invalidateQueries({ queryKey: dayKey }),
  })
  // Khóa theo ngày chứ không theo màn hình: sang màn khác rồi quay lại thì lần lưu vẫn đang chạy.
  const saving = useIsMutating({ mutationKey }) > 0
  return { ...mutation, saving }
}
