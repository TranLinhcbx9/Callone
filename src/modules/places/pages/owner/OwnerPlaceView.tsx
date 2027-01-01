/** Nội dung trang một quán của chủ, dựng khi đã có token và quán (xem OwnerGate). */
import { useState } from 'react'
import { PencilIcon, Trash2Icon } from 'lucide-react'
import { toast } from 'sonner'
import { getPlacesErrorMessage, isPlacesError } from '@/modules/places/api/errors'
import { PlaceDetails } from '@/modules/places/components/PlaceDetails'
import { canShareNatively, shareNatively } from '@/modules/places/components/share'
import type { Place, PlaceList } from '@/modules/places/domain/types'
import { useProfile } from '@/modules/places/hooks/useAccount'
import { useRememberList } from '@/modules/places/hooks/useLocalState'
import { useSetMapCard } from '@/modules/places/hooks/useMutations'
import { placesPaths, shareLink } from '@/modules/places/paths'
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

export interface OwnerPlaceViewProps {
  listId: string
  token: string
  list: PlaceList
  place: Place
  /** Chủ chọn "Xóa quán": trang hỏi lại rồi mới xóa. */
  onDelete: () => void
}

export function OwnerPlaceView({ listId, token, list, place, onDelete }: OwnerPlaceViewProps) {
  useDocumentTitle(`${place.name} · ${list.title}`)
  useRememberList(token, list)

  const setMapCard = useSetMapCard()
  const { copy } = useCopyToClipboard()
  /** Link phải để người dùng tự chép khi trình duyệt không cho chép. */
  const [manualLink, setManualLink] = useState<string | null>(null)
  const { viewToken } = list
  const profile = useProfile()
  // Không có link xem (mở bằng tài khoản) thì gửi link hồ sơ, chỉ khi hồ sơ công khai.
  const sharerId = profile.data?.visibility === 'public' ? profile.data.userId : null

  const placeUrl =
    viewToken !== null
      ? shareLink(window.location.origin, viewToken, place.id)
      : sharerId !== null
        ? `${window.location.origin}${placesPaths.profilePlace(sharerId, place.id)}`
        : null

  /** Gửi link XEM mở thẳng quán này, không bao giờ là link sửa. */
  async function sendPlace(url: string) {
    if (canShareNatively()) {
      const result = await shareNatively({ title: place.name, text: `${place.name} · ${place.city}`, url })
      if (result !== 'failed') return
    }
    if (await copy(url)) toast.success('Đã chép link quán này. Dán vào Zalo hay Messenger để gửi.')
    else setManualLink(url)
  }

  function setCard(ok: boolean) {
    if (place.version === null) return
    setMapCard.mutate(
      { token, placeId: place.id, ok, expectedVersion: place.version },
      {
        onSuccess: () => toast.success(ok ? 'Đã bật thẻ Google Maps' : 'Đã ẩn thẻ'),
        onError: (error) =>
          toast.error(
            // Câu chung cho PL_CONFLICT nói về việc "lưu", ở đây người dùng chỉ bấm một nút.
            isPlacesError(error, 'PL_CONFLICT')
              ? 'Quán này vừa được sửa ở máy khác. Xem lại rồi bấm lần nữa.'
              : getPlacesErrorMessage(error),
          ),
      },
    )
  }

  return (
    <>
      <PageHeader
        title={list.title}
        backHref={placesPaths.owner(listId)}
        actions={
          <Button variant="ghost" size="icon-lg" asChild>
            <AppLink href={placesPaths.ownerEdit(listId, place.id)} aria-label="Sửa quán">
              <PencilIcon />
            </AppLink>
          </Button>
        }
      />

      <PageBody className="flex flex-col gap-6">
        <PlaceDetails
          place={place}
          role="edit"
          onSend={placeUrl === null ? undefined : () => void sendPlace(placeUrl)}
          onConfirmCard={() => setCard(true)}
          onHideCard={() => setCard(false)}
          isSavingCard={setMapCard.isPending}
        />
        <Button
          type="button"
          variant="ghost"
          className="self-center text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={onDelete}
        >
          <Trash2Icon />
          Xóa quán
        </Button>
      </PageBody>

      <ResponsiveDialog
        open={manualLink !== null}
        onOpenChange={(open) => {
          if (!open) setManualLink(null)
        }}
        size="sm"
        title="Link quán này"
        description="Không chép tự động được. Nhấn giữ vào link để chép."
      >
        <Input
          readOnly
          value={manualLink ?? ''}
          aria-label="Link quán này"
          onFocus={(event) => event.currentTarget.select()}
        />
      </ResponsiveDialog>
    </>
  )
}
