import { useState } from 'react'
import { SearchXIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { getPlacesErrorMessage } from '@/modules/places/api/errors'
import { useDeletePlace } from '@/modules/places/hooks/useMutations'
import { ConfirmDialog } from '@/modules/places/pages/owner/ConfirmDialog'
import { OwnerGate, OwnerLoading } from '@/modules/places/pages/owner/OwnerGate'
import { OwnerPlaceView } from '@/modules/places/pages/owner/OwnerPlaceView'
import { placesPaths } from '@/modules/places/paths'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { toAppError } from '@/shared/lib/errors'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

/** Quán đang hỏi xóa. Giữ riêng vì xóa xong thì quán không còn trong danh sách nữa. */
interface Deletion {
  open: boolean
  token: string
  name: string
}

const skeleton = (
  <div aria-hidden="true" className="flex flex-col gap-4">
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
      <Skeleton className="h-6 w-3/5" />
      <Skeleton className="h-3.5 w-24" />
      <Skeleton className="h-4 w-4/5" />
      <Skeleton className="h-4 w-2/5" />
    </div>
    <Skeleton className="h-12 w-full rounded-lg" />
    <Skeleton className="h-12 w-full rounded-lg" />
  </div>
)

/** Trang một quán của chủ (/places/m/<id>/p/<id quán>). */
export function OwnerPlacePage() {
  const { listId = '', placeId = '' } = useParams<{ listId: string; placeId: string }>()
  return <OwnerPlace key={`${listId}/${placeId}`} listId={listId} placeId={placeId} />
}

function OwnerPlace({ listId, placeId }: { listId: string; placeId: string }) {
  const listHref = placesPaths.owner(listId)
  const deletePlace = useDeletePlace()
  const goToList = useGoBack(listHref)
  const [deletion, setDeletion] = useState<Deletion | null>(null)

  const closeDeletion = () => setDeletion((current) => current && { ...current, open: false })

  async function confirmDelete(token: string) {
    try {
      await deletePlace.mutateAsync({ token, placeId })
    } catch (error) {
      // Mất mạng thì giữ hộp để bấm lại: xóa một quán gửi lại bao nhiêu lần cũng được.
      if (toAppError(error).kind !== 'network') closeDeletion()
      toast.error(getPlacesErrorMessage(error))
      return
    }
    closeDeletion()
    toast.success('Đã xóa quán')
    goToList()
  }

  return (
    <>
      <OwnerGate listId={listId} backHref={listHref} skeleton={skeleton}>
        {(token, list, refreshing) => {
          const place = list.places.find((item) => item.id === placeId)
          if (place) {
            return (
              <OwnerPlaceView
                listId={listId}
                token={token}
                list={list}
                place={place}
                onDelete={() => setDeletion({ open: true, token, name: place.name })}
              />
            )
          }
          // Vừa xóa xong, hoặc quán mới thêm ở máy khác mà bản đang có chưa tới: đừng vội báo không thấy.
          if (refreshing || deletePlace.isPending || deletePlace.isSuccess) {
            return <OwnerLoading backHref={listHref} skeleton={skeleton} />
          }
          return (
            <>
              <PageHeader title={list.title} backHref={listHref} />
              <PageBody>
                <EmptyState
                  icon={<SearchXIcon />}
                  title="Không tìm thấy quán"
                  description="Quán này không còn trong danh sách, có thể đã bị xóa ở máy khác."
                  action={
                    <Button variant="outline" asChild>
                      {/* replace: trang của quán không còn thì không để lại trong lịch sử. */}
                      <AppLink href={listHref} replace>
                        Về danh sách
                      </AppLink>
                    </Button>
                  }
                />
              </PageBody>
            </>
          )
        }}
      </OwnerGate>

      <ConfirmDialog
        open={deletion?.open ?? false}
        onOpenChange={(open) => {
          if (!open) closeDeletion()
        }}
        title="Xóa quán?"
        description={deletion ? `"${deletion.name}" sẽ bị xóa khỏi danh sách, không lấy lại được.` : ''}
        confirmLabel="Xóa quán"
        isPending={deletePlace.isPending}
        onConfirm={() => {
          if (deletion) void confirmDelete(deletion.token)
        }}
      />
    </>
  )
}
