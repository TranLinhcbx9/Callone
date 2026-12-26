import { useIsMutating, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'
import { toast } from 'sonner'
import { listEntries, readDay, saveEntry, type KnownFiles } from '@/modules/journal/api/entries'
import { journalError } from '@/modules/journal/api/errors'
import { connectGoogle, google } from '@/modules/journal/api/google'
import { journalKeys } from '@/modules/journal/api/keys'
import { draftSaved, draftSending } from '@/modules/journal/domain/draft'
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

/** Lưu bản nháp của một ngày. Chữ chỉ bị xóa khỏi máy sau khi Drive đã nhận, và chỉ khi ô còn đúng chữ đó. */
export function useSaveEntry(date: string) {
  const queryClient = useQueryClient()
  const dayKey = journalKeys.day(date)
  const mutationKey = journalKeys.save(date)
  const mutation = useMutation({
    mutationKey,
    // Lưu lần lượt, kể cả khác ngày: hai lần lưu đầu tiên chạy song song sẽ tạo hai bộ thư mục.
    scope: { id: 'journal-save' },
    mutationFn: async () => {
      const draft = journalStore.getDraft(date)
      if (!draft) throw journalError('JN_DRIVE')
      let sent = draft.text
      const result = await saveEntry(
        google,
        { date, text: draft.text, attempt: draft.attempt, now: new Date() },
        (block) => {
          journalStore.setDraft(date, draftSending(journalStore.getDraft(date), sent, block))
          sent = block.text
        },
        knownFiles,
      )
      return { ...result, sent }
    },
    onMutate: () => queryClient.cancelQueries({ queryKey: dayKey }),
    onSuccess: async ({ status, entry, sent }) => {
      // Lần tải bài chạy trong lúc đang lưu có thể trả bản cũ: hủy nó trước khi đặt bản mới.
      await queryClient.cancelQueries({ queryKey: dayKey })
      queryClient.setQueryData(dayKey, entry)
      void queryClient.invalidateQueries({ queryKey: journalKeys.entries() })
      const draft = journalStore.getDraft(date)
      if (status === 'needs-trim') {
        // Đoạn cũ đã nằm trong file: quên nó để lần Lưu sau nối đúng những gì còn trong ô.
        if (draft) journalStore.setDraft(date, { text: draft.text, attempt: null })
        return
      }
      journalStore.setDraft(date, draftSaved(draft, sent))
      toast.success('Đã lưu vào Drive')
    },
    // onMutate đã hủy lần tải bài của ngày này: lưu hỏng thì tải lại, không thì màn hình chờ mãi.
    onError: () => void queryClient.invalidateQueries({ queryKey: dayKey }),
  })
  // Khóa theo ngày chứ không theo màn hình: sang màn khác rồi quay lại thì lần lưu vẫn đang chạy.
  const saving = useIsMutating({ mutationKey }) > 0
  return { ...mutation, saving }
}
