import { useParams } from 'react-router'
import { FormSkeleton } from '@/modules/places/pages/form/FormStates'
import { PlaceFormScreen } from '@/modules/places/pages/form/PlaceFormScreen'
import { OwnerGate } from '@/modules/places/pages/owner/OwnerGate'
import { placesPaths } from '@/modules/places/paths'

/**
 * Form thêm quán (/places/m/<id>/new) và sửa quán (/places/m/<id>/p/<id quán>/edit).
 * OwnerGate lo phần chưa mở được danh sách: máy không giữ link sửa, link đã đổi, mất mạng.
 */
export function PlaceFormPage() {
  const { listId = '', placeId } = useParams<{ listId: string; placeId?: string }>()
  const backHref = placeId === undefined ? placesPaths.owner(listId) : placesPaths.ownerPlace(listId, placeId)

  return (
    <OwnerGate listId={listId} backHref={backHref} skeleton={<FormSkeleton />}>
      {(token, list, refreshing) => (
        // key: sang quán khác thì dựng lại, không mang chữ của quán trước theo.
        <PlaceFormScreen
          key={`${listId}/${placeId ?? 'new'}`}
          token={token}
          listId={listId}
          list={list}
          placeId={placeId}
          refreshing={refreshing}
        />
      )}
    </OwnerGate>
  )
}
