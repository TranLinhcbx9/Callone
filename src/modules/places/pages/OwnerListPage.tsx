import { useRef, useState } from 'react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { getPlacesErrorMessage, isPlacesError } from '@/modules/places/api/errors'
import { PlaceListSkeleton } from '@/modules/places/components/PlaceList'
import { useForgetList } from '@/modules/places/hooks/useLocalState'
import { useDeleteList } from '@/modules/places/hooks/useMutations'
import { ConfirmDialog } from '@/modules/places/pages/owner/ConfirmDialog'
import { OwnerGate } from '@/modules/places/pages/owner/OwnerGate'
import { OwnerListView } from '@/modules/places/pages/owner/OwnerListView'
import { placesPaths } from '@/modules/places/paths'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { toAppError } from '@/shared/lib/errors'
import { Skeleton } from '@/shared/ui/skeleton'

/** Danh sách đang hỏi xóa. Giữ riêng vì xóa xong thì token và dữ liệu không còn trên máy nữa. */
interface Deletion {
  open: boolean
  token: string
  title: string
  count: number
}

/** Trang danh sách của chủ (/places/m/<id>). */
export function OwnerListPage() {
  const { listId = '' } = useParams<{ listId: string }>()
  // key: sang danh sách khác thì dựng lại, không mang trạng thái của danh sách trước theo.
  return <OwnerList key={listId} listId={listId} />
}

function OwnerList({ listId }: { listId: string }) {
  const goHome = useGoBack(placesPaths.home())
  const deleteList = useDeleteList()
  const forgetList = useForgetList()
  // Hộp hỏi lại nằm ở đây, ngoài OwnerGate, để không bị gỡ ngang khi màn hình bên dưới đổi.
  const [deletion, setDeletion] = useState<Deletion | null>(null)
  const [gone, setGone] = useState(false)
  const lostResponse = useRef(false)

  const closeDeletion = () => setDeletion((current) => current && { ...current, open: false })

  async function confirmDelete(token: string) {
    try {
      await deleteList.mutateAsync({ token, listId })
    } catch (error) {
      // Lần trước rớt mạng mà giờ báo không tìm thấy: server đã xóa được, chỉ mất phản hồi.
      if (!(lostResponse.current && isPlacesError(error, 'PL_LIST_NOT_FOUND'))) {
        if (toAppError(error).kind === 'network') lostResponse.current = true
        else closeDeletion()
        toast.error(getPlacesErrorMessage(error))
        return
      }
      setGone(true)
      forgetList(listId)
    }
    closeDeletion()
    toast.success('Đã xóa danh sách')
    goHome()
  }

  return (
    <>
      <OwnerGate
        listId={listId}
        backHref={placesPaths.home()}
        leaving={gone || deleteList.isPending || deleteList.isSuccess}
        skeleton={
          <div className="flex flex-col gap-4">
            <Skeleton className="h-10 w-full rounded-lg" />
            <PlaceListSkeleton />
          </div>
        }
      >
        {(token, list) => (
          <OwnerListView
            listId={listId}
            token={token}
            list={list}
            onDelete={() => setDeletion({ open: true, token, title: list.title, count: list.places.length })}
          />
        )}
      </OwnerGate>

      <ConfirmDialog
        open={deletion?.open ?? false}
        onOpenChange={(open) => {
          if (!open) closeDeletion()
        }}
        title="Xóa danh sách?"
        description={
          deletion
            ? `"${deletion.title}"${deletion.count > 0 ? ` cùng ${deletion.count} quán` : ''} sẽ bị xóa. Link sửa và link xem đều hết dùng, không lấy lại được.`
            : ''
        }
        confirmLabel="Xóa danh sách"
        isPending={deleteList.isPending}
        onConfirm={() => {
          if (deletion) void confirmDelete(deletion.token)
        }}
      />
    </>
  )
}
