/** Nội dung trang danh sách của chủ, dựng khi đã có token và dữ liệu (xem OwnerGate). */
import { useState } from 'react'
import { MoreHorizontalIcon, PencilIcon, PlusIcon, ShareIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { getPlacesErrorMessage } from '@/modules/places/api/errors'
import type { EditLinkSavedBy } from '@/modules/places/components/EditLinkActions'
import { EditLinkNotice } from '@/modules/places/components/EditLinkNotice'
import { PlaceFilters } from '@/modules/places/components/PlaceFilters'
import { PlaceList } from '@/modules/places/components/PlaceList'
import { ProfileShareDialog } from '@/modules/places/components/ProfileShareDialog'
import { ShareDialog } from '@/modules/places/components/ShareDialog'
import { cityOptions, filterPlaces, sortForOwner, tagOptions } from '@/modules/places/domain/list'
import type { PlaceList as PlaceListData, PlaceStatus } from '@/modules/places/domain/types'
import { useAccountId, useProfile } from '@/modules/places/hooks/useAccount'
import { useEditLinkReminder, useRememberList } from '@/modules/places/hooks/useLocalState'
import { useRotateEdit, useRotateView } from '@/modules/places/hooks/useMutations'
import { ClaimNotice } from '@/modules/places/pages/account/ClaimNotice'
import { RenameListDialog } from '@/modules/places/pages/owner/RenameListDialog'
import { useListFilter } from '@/modules/places/pages/owner/useListFilter'
import { placesPaths, shareLink } from '@/modules/places/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import type { AppError } from '@/shared/lib/errors'
import { AppLink } from '@/shared/ui/AppLink'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { FloatingAction } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/shared/ui/dropdown-menu'

function reportRotateError(error: AppError) {
  toast.error(
    getPlacesErrorMessage(error),
    error.kind === 'network'
      ? { description: 'Chưa biết link đã đổi hay chưa. Có mạng lại thì bấm đổi lần nữa rồi hãy gửi link.' }
      : undefined,
  )
}

export interface OwnerListViewProps {
  listId: string
  token: string
  list: PlaceListData
  /** Chủ chọn "Xóa danh sách": trang hỏi lại rồi mới xóa. */
  onDelete: () => void
}

export function OwnerListView({ listId, token, list, onDelete }: OwnerListViewProps) {
  useDocumentTitle(list.title)
  useRememberList(token, list)

  const [needsReminder, markSaved] = useEditLinkReminder(listId)
  const rotateView = useRotateView()
  const rotateEdit = useRotateEdit()
  const [overlay, setOverlay] = useState<'none' | 'share' | 'rename'>('none')
  const [filter, patchFilter] = useListFilter(listId)
  const accountId = useAccountId()
  const profile = useProfile()

  const status: PlaceStatus = filter.status ?? 'eaten'
  const inTab = list.places.filter((place) => place.status === status)
  const shown = sortForOwner(filterPlaces(inTab, filter))
  const eaten = list.places.filter((place) => place.status === 'eaten').length
  const editUrl = shareLink(window.location.origin, token)

  function saveEditLink(how: EditLinkSavedBy) {
    markSaved()
    // Lời nhắc biến mất cùng lúc với nút vừa bấm, nên báo lại bằng toast.
    toast.success(how === 'copied' ? 'Đã chép link sửa. Cất vào chỗ chỉ mình bạn mở được.' : 'Đã gửi link sửa')
  }

  function rotateViewLink() {
    if (list.viewVersion === null) return
    rotateView.mutate(
      { token, listId, expectedVersion: list.viewVersion },
      {
        onSuccess: () => toast.success('Đã đổi link xem. Nhớ gửi lại link mới cho bạn bè.'),
        onError: reportRotateError,
      },
    )
  }

  function rotateEditLink() {
    rotateEdit.mutate(
      { token, listId },
      {
        onSuccess: () => toast.success('Đã đổi cả hai link. Cất link sửa mới và gửi lại link xem.'),
        onError: reportRotateError,
      },
    )
  }

  /** Nút nổi khi đang có quán, nút trong trạng thái trống khi chưa: mỗi màn hình chỉ một nút màu nhấn. */
  const addButton = (floating: boolean) => (
    <Button size="lg" className={floating ? 'rounded-full px-5 shadow-md' : undefined} asChild>
      <AppLink href={placesPaths.ownerNew(listId)}>
        <PlusIcon />
        Thêm quán
      </AppLink>
    </Button>
  )

  return (
    <>
      <PageHeader
        title={list.title}
        backHref={placesPaths.home()}
        actions={
          <>
            <Button
              variant="ghost"
              size="icon-lg"
              aria-label={list.viewToken === null ? 'Chia sẻ hồ sơ' : 'Chia sẻ danh sách'}
              onClick={() => setOverlay('share')}
            >
              <ShareIcon />
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon-lg" aria-label="Tùy chọn danh sách">
                  <MoreHorizontalIcon />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-auto min-w-48">
                <DropdownMenuItem onSelect={() => setOverlay('rename')}>
                  <PencilIcon />
                  Đổi tên danh sách
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onSelect={onDelete}>
                  <Trash2Icon />
                  Xóa danh sách
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </>
        }
      />

      <PageBody padBottom={inTab.length > 0} className="flex flex-col gap-4">
        <ClaimNotice listId={listId} token={token} />
        {needsReminder && <EditLinkNotice editUrl={editUrl} listTitle={list.title} onSaved={saveEditLink} />}
        {list.places.length > 0 && (
          <PlaceFilters
            value={filter}
            onChange={patchFilter}
            cities={cityOptions(inTab)}
            tags={tagOptions(inTab)}
            statusCounts={{ eaten, want: list.places.length - eaten }}
          />
        )}
        <PlaceList
          places={shown}
          role="edit"
          totalCount={inTab.length}
          status={list.places.length === 0 ? null : status}
          getHref={(place) => placesPaths.ownerPlace(listId, place.id)}
          onClearFilters={() => patchFilter({ query: '', city: null, mealTime: null, tag: null })}
          emptyAction={addButton(false)}
        />
      </PageBody>

      {inTab.length > 0 && <FloatingAction>{addButton(true)}</FloatingAction>}

      {list.viewToken === null ? (
        <ProfileShareDialog
          open={overlay === 'share'}
          onOpenChange={(open) => setOverlay(open ? 'share' : 'none')}
          profileUrl={accountId ? `${window.location.origin}${placesPaths.profile(accountId)}` : ''}
          visibility={profile.data?.visibility ?? null}
        />
      ) : (
        <ShareDialog
          open={overlay === 'share'}
          onOpenChange={(open) => setOverlay(open ? 'share' : 'none')}
          listTitle={list.title}
          viewUrl={shareLink(window.location.origin, list.viewToken)}
          editUrl={editUrl}
          onRotateView={rotateViewLink}
          onRotateEdit={rotateEditLink}
          isRotatingView={rotateView.isPending}
          isRotatingEdit={rotateEdit.isPending}
          onEditLinkSaved={markSaved}
        />
      )}
      <RenameListDialog
        open={overlay === 'rename'}
        onOpenChange={(open) => setOverlay(open ? 'rename' : 'none')}
        token={token}
        title={list.title}
      />
    </>
  )
}
