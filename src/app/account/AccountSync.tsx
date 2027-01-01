import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { ownerDeps } from '@/app/account/deps'
import { runSignedIn } from '@/app/account/session'
import { useAuth } from '@/shared/hooks/useAuth'
import { getOwnerId } from '@/shared/lib/accountOwner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/shared/ui/alert-dialog'

/** Tài khoản đã đồng bộ trong lần mở app này, để không chạy lại khi component được gắn lại. */
let synced: string | null = null

interface Question {
  accountId: string
  warnings: string[]
  answer(agreed: boolean): void
}

/** Mỗi lần mở app khi đang đăng nhập, và ngay sau khi đăng nhập. Chỉ vẽ khi phải hỏi trước lúc đổi tài khoản. */
export function AccountSync() {
  const auth = useAuth()
  const queryClient = useQueryClient()
  const [question, setQuestion] = useState<Question | null>(null)

  useEffect(() => {
    if (auth.status === 'signed-out') synced = null
    if (auth.status !== 'signed-in' || synced === auth.account.id) return
    const { account } = auth
    synced = account.id
    const previous = getOwnerId()
    const confirmSwitch = (warnings: string[]) =>
      new Promise<boolean>((answer) => setQuestion({ accountId: account.id, warnings, answer }))
    void runSignedIn(account, { ...ownerDeps, confirmSwitch })
      .then(() => {
        // Cache còn giữ dữ liệu của chủ cũ.
        if (previous !== null && previous !== account.id && getOwnerId() === account.id) return queryClient.resetQueries()
      })
      .catch(() => {
        synced = null
        toast.error('Chưa chuyển được dữ liệu sang tài khoản này. Tải lại trang để thử lại.')
      })
  }, [auth, queryClient])

  // Phiên đổi trong lúc đang hỏi (tab khác đăng xuất) thì câu hỏi hết nghĩa.
  const open = question !== null && auth.status === 'signed-in' && auth.account.id === question.accountId
  const answer = (agreed: boolean) => {
    question?.answer(agreed)
    setQuestion(null)
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next) answer(false)
      }}
    >
      <AlertDialogContent size="sm">
        <AlertDialogHeader>
          <AlertDialogTitle>Đổi sang tài khoản khác?</AlertDialogTitle>
          <AlertDialogDescription>
            Máy này đang giữ dữ liệu của tài khoản khác. {question?.warnings.join(' ')} Bấm Thôi để giữ nguyên và đăng
            xuất tài khoản vừa đăng nhập.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Thôi</AlertDialogCancel>
          <AlertDialogAction variant="destructive" onClick={() => answer(true)}>
            Xóa và đổi tài khoản
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
