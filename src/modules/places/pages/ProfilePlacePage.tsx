import { SearchXIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { toast } from 'sonner'
import { PlaceDetails } from '@/modules/places/components/PlaceDetails'
import { canShareNatively, shareNatively } from '@/modules/places/components/share'
import type { Place, PublicProfile } from '@/modules/places/domain/types'
import { usePublicProfile } from '@/modules/places/hooks/useAccount'
import { ProfileError } from '@/modules/places/pages/account/ProfileStates'
import { SharedPlaceLoading } from '@/modules/places/pages/shared-link/SharedStates'
import { placesPaths } from '@/modules/places/paths'
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'

/** Một quán trong hồ sơ công khai (/places/u/<id>/p/<id quán>). */
export function ProfilePlacePage() {
  const params = useParams<{ userId: string; placeId: string }>()
  const userId = (params.userId ?? '').toLowerCase()
  const placeId = (params.placeId ?? '').toLowerCase()
  const query = usePublicProfile(userId)
  const backHref = placesPaths.profile(userId)

  if (query.error && (query.error.code === 'PL_LIST_NOT_FOUND' || !query.data)) {
    return <ProfileError error={query.error} onRetry={() => void query.refetch()} />
  }
  if (!query.data) return <SharedPlaceLoading backHref={backHref} />
  const place = query.data.places.find((item) => item.id === placeId)
  if (place) return <ViewPlace profile={query.data} place={place} />
  if (query.isFetching) return <SharedPlaceLoading backHref={backHref} />
  return (
    <>
      <PageHeader title={query.data.name} backHref={backHref} />
      <EmptyState
        className="pt-16"
        icon={<SearchXIcon />}
        title="Không tìm thấy quán"
        description="Quán này đã bị xóa, hoặc chủ không còn chia sẻ nó."
        action={
          <Button variant="outline" asChild>
            <AppLink href={backHref} replace>
              Xem các quán khác
            </AppLink>
          </Button>
        }
      />
    </>
  )
}

function ViewPlace({ profile, place }: { profile: PublicProfile; place: Place }) {
  useDocumentTitle(place.name)
  const { copy } = useCopyToClipboard()

  async function send() {
    const url = `${window.location.origin}${placesPaths.profilePlace(profile.userId, place.id)}`
    if (canShareNatively()) {
      const result = await shareNatively({ title: place.name, text: `${place.name}, ${place.city}`, url })
      if (result !== 'failed') return
    }
    if (await copy(url)) toast.success('Đã chép link quán')
    else toast.error('Không chép được link. Hãy chép địa chỉ trên thanh trình duyệt.')
  }

  return (
    <>
      <PageHeader title={profile.name} backHref={placesPaths.profile(profile.userId)} />
      <PageBody>
        <PlaceDetails place={place} role="view" onSend={() => void send()} />
      </PageBody>
    </>
  )
}
