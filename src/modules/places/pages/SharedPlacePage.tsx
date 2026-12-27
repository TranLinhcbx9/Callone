import { SearchXIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { PlaceDetails } from '@/modules/places/components/PlaceDetails'
import { canShareNatively, shareNatively } from '@/modules/places/components/share'
import type { Place, PlaceList } from '@/modules/places/domain/types'
import { placesPaths, shareLink } from '@/modules/places/paths'
import { SharedListNotFound, SharedLoadFailed, SharedPlaceLoading } from '@/modules/places/pages/shared-link/SharedStates'
import { useSharedList } from '@/modules/places/pages/shared-link/useSharedList'
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'

/**
 * Một quán mở từ link chia sẻ ("Gửi quán này" hoặc bấm từ danh sách). Link sửa thì được chuyển sang trang quán của chủ.
 */
export function SharedPlacePage() {
  const params = useParams<{ token: string; placeId: string }>()
  const token = params.token ?? ''
  // Server trả id chữ thường, link chép tay có thể viết hoa.
  const placeId = (params.placeId ?? '').toLowerCase()
  const shared = useSharedList(token, (listId) => placesPaths.ownerPlace(listId, placeId))
  const listHref = placesPaths.shared(token)

  if (shared.status === 'loading') return <SharedPlaceLoading backHref={listHref} />
  if (shared.status === 'not-found') return <SharedListNotFound token={token} />
  if (shared.status === 'failed') return <SharedLoadFailed error={shared.error} onRetry={shared.retry} />

  const place = shared.list.places.find((item) => item.id === placeId)
  if (place) return <ViewerPlace token={token} list={shared.list} place={place} />
  // Bản đã tải có thể cũ hơn link vừa nhận: đợi tải xong rồi mới kết luận là không có quán.
  if (shared.refreshing) return <SharedPlaceLoading backHref={listHref} />
  return <PlaceUnavailable listTitle={shared.list.title} listHref={listHref} />
}

function ViewerPlace({ token, list, place }: { token: string; list: PlaceList; place: Place }) {
  useDocumentTitle(place.name)
  const { copy } = useCopyToClipboard()

  async function send() {
    const url = shareLink(window.location.origin, token, place.id)
    if (canShareNatively()) {
      const result = await shareNatively({ title: place.name, text: `${place.name}, ${place.city}`, url })
      // Chỉ khi hộp chia sẻ bị chặn (WebView cũ) mới chuyển sang chép link.
      if (result !== 'failed') return
    }
    if (await copy(url)) toast.success('Đã chép link quán')
    else toast.error('Không chép được link. Hãy chép địa chỉ trên thanh trình duyệt.')
  }

  return (
    <>
      <PageHeader title={list.title} backHref={placesPaths.shared(token)} />
      <PageBody>
        <PlaceDetails place={place} role="view" onSend={() => void send()} />
      </PageBody>
    </>
  )
}

function PlaceUnavailable({ listTitle, listHref }: { listTitle: string; listHref: string }) {
  useDocumentTitle(listTitle)
  return (
    <>
      <PageHeader title={listTitle} backHref={listHref} />
      <EmptyState
        className="pt-16"
        icon={<SearchXIcon />}
        title="Không tìm thấy quán"
        description="Quán này đã bị xóa, hoặc chủ danh sách không còn chia sẻ nó."
        action={
          <Button variant="outline" asChild>
            <AppLink href={listHref} replace>
              Xem cả danh sách
            </AppLink>
          </Button>
        }
      />
    </>
  )
}
