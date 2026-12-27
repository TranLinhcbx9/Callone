/**
 * Màn hình đang tải, không tìm thấy và tải lỗi của các trang link chia sẻ.
 */
import { LinkIcon, TriangleAlertIcon, WifiOffIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import { toast } from 'sonner'
import { getPlacesErrorMessage } from '@/modules/places/api/errors'
import { PlaceListSkeleton } from '@/modules/places/components/PlaceList'
import { useForgetList, useSavedLists } from '@/modules/places/hooks/useLocalState'
import { placesPaths } from '@/modules/places/paths'
import { placesStore } from '@/modules/places/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import type { AppError } from '@/shared/lib/errors'
import { AppLink } from '@/shared/ui/AppLink'
import { ErrorState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

/** Thanh xám thay cho chữ trong header khi chưa có tên. Là span vì nằm trong h1 và p. */
function TextSkeleton({ className }: { className: string }) {
  return <span aria-hidden="true" className={`inline-block animate-pulse rounded-md bg-muted align-middle ${className}`} />
}

export function SharedListLoading() {
  return (
    <>
      <PageHeader
        title={<TextSkeleton className="h-5 w-40" />}
        subtitle={<TextSkeleton className="h-3.5 w-24" />}
        backHref={placesPaths.home()}
      />
      <PageBody className="flex flex-col gap-5" aria-busy="true">
        <span role="status" className="sr-only">
          Đang tải danh sách…
        </span>
        <div aria-hidden="true" className="flex flex-col gap-3">
          <Skeleton className="h-10 w-full rounded-lg" />
          <div className="flex gap-2">
            <Skeleton className="h-10 w-32 rounded-full" />
            <Skeleton className="h-10 w-20 rounded-full" />
          </div>
        </div>
        <PlaceListSkeleton />
      </PageBody>
    </>
  )
}

export function SharedPlaceLoading({ backHref }: { backHref: string }) {
  return (
    <>
      <PageHeader title={<TextSkeleton className="h-5 w-40" />} backHref={backHref} />
      <PageBody aria-busy="true">
        <span role="status" className="sr-only">
          Đang tải quán…
        </span>
        <div aria-hidden="true" className="flex flex-col gap-6">
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
            <Skeleton className="h-7 w-3/5" />
            <Skeleton className="h-3.5 w-1/4" />
            <Skeleton className="h-5 w-28" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-4 w-1/2" />
          </div>
          <div className="flex flex-col gap-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        </div>
      </PageBody>
    </>
  )
}

function HomeButton() {
  return (
    <Button variant="ghost" asChild>
      <AppLink href={placesPaths.home()}>Về trang Quán ăn</AppLink>
    </Button>
  )
}

/** PL_LIST_NOT_FOUND: link sai, đã đổi hoặc danh sách đã xóa. Server cố ý không cho biết là trường hợp nào. */
export function SharedListNotFound({ token }: { token: string }) {
  useDocumentTitle('Quán ăn')
  const navigate = useNavigate()
  const forgetList = useForgetList()
  const saved = useSavedLists().find((list) => list.token === token)
  // Còn lần đổi link sửa đang chờ thì danh sách có thể vẫn sống dưới link mới: xóa khỏi máy là mất luôn link đó.
  const forgettable = saved !== undefined && placesStore.getPendingEditRotation(saved.listId) === null

  function forget(listId: string) {
    forgetList(listId)
    void navigate(placesPaths.home(), { replace: true })
    toast.success('Đã xóa khỏi máy này')
  }

  return (
    <>
      <PageHeader title="Quán ăn" backHref={placesPaths.home()} />
      <ErrorState
        className="pt-16"
        icon={<LinkIcon />}
        title="Không tìm thấy danh sách"
        description="Link này không đúng, đã được đổi hoặc danh sách đã bị xóa. Hãy nhờ người gửi cho bạn link mới."
        onRetry={() => void navigate(placesPaths.home(), { state: { pasteLink: true } })}
        retryLabel="Dán link khác"
        action={
          <>
            <HomeButton />
            {forgettable && (
              <Button
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={() => forget(saved.listId)}
              >
                Xóa khỏi máy này
              </Button>
            )}
          </>
        }
      />
    </>
  )
}

/** Mất mạng, app cũ hơn server hay lỗi lạ: chưa biết link đúng hay sai nên cho thử lại. */
export function SharedLoadFailed({ error, onRetry }: { error: AppError; onRetry: () => void }) {
  useDocumentTitle('Quán ăn')
  // App cũ thì gọi lại vẫn đọc không được, phải tải lại trang để lấy bản mới.
  const outdated = error.kind === 'outdated'
  return (
    <>
      <PageHeader title="Quán ăn" backHref={placesPaths.home()} />
      <ErrorState
        className="pt-16"
        icon={error.kind === 'network' ? <WifiOffIcon /> : <TriangleAlertIcon />}
        title="Không tải được danh sách"
        description={getPlacesErrorMessage(error)}
        onRetry={outdated ? () => window.location.reload() : onRetry}
        retryLabel={outdated ? 'Tải lại trang' : 'Thử lại'}
        action={<HomeButton />}
      />
    </>
  )
}
