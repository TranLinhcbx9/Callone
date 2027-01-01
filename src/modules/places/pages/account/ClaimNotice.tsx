import { useState } from 'react'
import { toast } from 'sonner'
import { TOKEN_PATTERN } from '@/modules/places/api/contract'
import { getPlacesErrorMessage, isPlacesError } from '@/modules/places/api/errors'
import { useClaimList, useMyLists, useOwnedIds, useProfile } from '@/modules/places/hooks/useAccount'
import { ConfirmDialog } from '@/modules/places/pages/owner/ConfirmDialog'
import { Notice } from '@/shared/ui/Notice'
import { Button } from '@/shared/ui/button'

/** Lời mời nhận danh sách cũ (đang mở bằng link sửa) vào tài khoản. Chỉ hiện khi biết chắc nó chưa thuộc mình. */
export function ClaimNotice({ listId, token }: { listId: string; token: string }) {
  const myLists = useMyLists()
  const owned = useOwnedIds()
  const profile = useProfile()
  const claim = useClaimList()
  const [asking, setAsking] = useState(false)
  const [taken, setTaken] = useState(false)

  if (!TOKEN_PATTERN.test(token) || taken || !myLists.data || !profile.data) return null
  if (owned.includes(listId) || myLists.data.some((list) => list.id === listId)) return null

  const warning =
    profile.data.visibility === 'public'
      ? 'Hồ sơ của bạn đang công khai: nhận xong, ai cũng xem được quán đã ăn và không ẩn trong danh sách này.'
      : 'Hồ sơ của bạn đang riêng tư nên vẫn chỉ người có link xem thấy.'

  function confirm() {
    claim.mutate(
      { token, listId },
      {
        onSuccess: () => {
          setAsking(false)
          toast.success('Đã nhận danh sách vào tài khoản')
        },
        onError: (error) => {
          setAsking(false)
          if (isPlacesError(error, 'PL_CONFLICT')) {
            setTaken(true)
            toast.error('Danh sách này đã thuộc tài khoản khác.')
          } else toast.error(getPlacesErrorMessage(error))
        },
      },
    )
  }

  return (
    <>
      <Notice
        tone="info"
        action={
          <Button type="button" variant="outline" onClick={() => setAsking(true)}>
            Nhận
          </Button>
        }
      >
        Nhận danh sách này vào tài khoản để sửa được trên máy khác.
      </Notice>
      <ConfirmDialog
        open={asking}
        onOpenChange={setAsking}
        title="Nhận vào tài khoản?"
        description={warning}
        confirmLabel="Nhận danh sách"
        isPending={claim.isPending}
        onConfirm={confirm}
      />
    </>
  )
}
