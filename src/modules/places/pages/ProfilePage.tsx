import { useMemo } from 'react'
import { useParams } from 'react-router'
import { PlaceFilters } from '@/modules/places/components/PlaceFilters'
import { PlaceList } from '@/modules/places/components/PlaceList'
import { cityOptions, filterPlaces, sortForViewer, tagOptions } from '@/modules/places/domain/list'
import type { PublicProfile } from '@/modules/places/domain/types'
import { usePublicProfile } from '@/modules/places/hooks/useAccount'
import { ProfileError } from '@/modules/places/pages/account/ProfileStates'
import { SharedListLoading } from '@/modules/places/pages/shared-link/SharedStates'
import { NO_FILTER, useViewerFilter } from '@/modules/places/pages/shared-link/useViewerFilter'
import { placesPaths } from '@/modules/places/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

/** Hồ sơ công khai (/places/u/<id>): chỉ xem. */
export function ProfilePage() {
  const { userId = '' } = useParams<{ userId: string }>()
  const query = usePublicProfile(userId.toLowerCase())

  // Lỗi "không tìm thấy" thắng dữ liệu cũ: chủ vừa chuyển riêng tư thì không cho xem tiếp.
  if (query.error && (query.error.code === 'PL_LIST_NOT_FOUND' || !query.data)) {
    return <ProfileError error={query.error} onRetry={() => void query.refetch()} />
  }
  if (!query.data) return <SharedListLoading />
  return <Profile key={query.data.userId} profile={query.data} />
}

function Profile({ profile }: { profile: PublicProfile }) {
  useDocumentTitle(profile.name)
  const [filter, patchFilter] = useViewerFilter(profile.userId)
  const { places } = profile
  const cities = useMemo(() => cityOptions(places), [places])
  const tags = useMemo(() => tagOptions(places), [places])
  const visible = useMemo(() => sortForViewer(filterPlaces(places, filter)), [places, filter])

  return (
    <>
      <PageHeader title={profile.name} subtitle="Hồ sơ công khai" backHref={placesPaths.home()} />
      <PageBody className="flex flex-col gap-5">
        {places.length > 0 && <PlaceFilters value={filter} onChange={patchFilter} cities={cities} tags={tags} />}
        <PlaceList
          places={visible}
          role="view"
          totalCount={places.length}
          getHref={(place) => placesPaths.profilePlace(profile.userId, place.id)}
          onClearFilters={() => patchFilter(NO_FILTER)}
        />
      </PageBody>
    </>
  )
}
