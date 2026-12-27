import { useMemo } from 'react'
import { useParams } from 'react-router'
import { PlaceFilters } from '@/modules/places/components/PlaceFilters'
import { PlaceList } from '@/modules/places/components/PlaceList'
import { cityOptions, filterPlaces, sortForViewer, tagOptions } from '@/modules/places/domain/list'
import type { PlaceList as PlaceListData } from '@/modules/places/domain/types'
import { placesPaths } from '@/modules/places/paths'
import { SharedListLoading, SharedListNotFound, SharedLoadFailed } from '@/modules/places/pages/shared-link/SharedStates'
import { useSharedList } from '@/modules/places/pages/shared-link/useSharedList'
import { NO_FILTER, useViewerFilter } from '@/modules/places/pages/shared-link/useViewerFilter'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

/**
 * Trang của link chia sẻ. Link sửa thì được chuyển sang trang của chủ; link xem ở lại đây với danh sách chỉ đọc.
 */
export function SharedListPage() {
  const { token = '' } = useParams<{ token: string }>()
  const shared = useSharedList(token, placesPaths.owner)

  if (shared.status === 'loading') return <SharedListLoading />
  if (shared.status === 'not-found') return <SharedListNotFound token={token} />
  if (shared.status === 'failed') return <SharedLoadFailed error={shared.error} onRetry={shared.retry} />
  return <ViewerList key={shared.list.id} token={token} list={shared.list} />
}

function ViewerList({ token, list }: { token: string; list: PlaceListData }) {
  useDocumentTitle(list.title)
  const [filter, patchFilter] = useViewerFilter(list.id)
  const { places } = list
  const cities = useMemo(() => cityOptions(places), [places])
  const tags = useMemo(() => tagOptions(places), [places])
  const visible = useMemo(() => sortForViewer(filterPlaces(places, filter)), [places, filter])

  return (
    <>
      <PageHeader title={list.title} subtitle="Danh sách chỉ xem" backHref={placesPaths.home()} />
      <PageBody className="flex flex-col gap-5">
        {places.length > 0 && <PlaceFilters value={filter} onChange={patchFilter} cities={cities} tags={tags} />}
        <PlaceList
          places={visible}
          role="view"
          totalCount={places.length}
          getHref={(place) => placesPaths.sharedPlace(token, place.id)}
          onClearFilters={() => patchFilter(NO_FILTER)}
        />
      </PageBody>
    </>
  )
}
