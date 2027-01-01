/**
 * Cửa vào chung của các trang của chủ (/places/m/...). Đường dẫn không chứa khóa, nên phải lấy được token trên máy và
 * danh sách từ server rồi mới dựng trang. Không được thì nói rõ vì sao và làm gì tiếp: thường là dán lại link sửa.
 */
import { useState, type ReactNode } from 'react'
import { KeyRoundIcon, LinkIcon, WifiOffIcon } from 'lucide-react'
import { useNavigate } from 'react-router'
import type { PlaceList } from '@/modules/places/domain/types'
import { useMyLists } from '@/modules/places/hooks/useAccount'
import { useForgetList, useSavedList } from '@/modules/places/hooks/useLocalState'
import { useOwnerList } from '@/modules/places/hooks/useOwnerList'
import { SignInButton } from '@/modules/places/pages/account/SignInButton'
import { SharedLoadFailed } from '@/modules/places/pages/shared-link/SharedStates'
import { placesPaths } from '@/modules/places/paths'
import { isAccountEntry } from '@/modules/places/storage'
import { useAuth } from '@/shared/hooks/useAuth'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState, ErrorState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'

export interface OwnerLoadingProps {
  /** Trang cha, cho nút quay lại trong lúc đang tải. */
  backHref: string
  /** Khung xương phần thân, cùng hình với trang thật để không nhảy khi dữ liệu về. */
  skeleton: ReactNode
}

export function OwnerLoading({ backHref, skeleton }: OwnerLoadingProps) {
  return (
    <>
      <PageHeader
        title={<span className="inline-block h-5 w-40 animate-pulse rounded-md bg-muted align-middle" />}
        backHref={backHref}
      />
      <PageBody aria-busy="true">
        <span role="status" className="sr-only">
          Đang tải danh sách…
        </span>
        {skeleton}
      </PageBody>
    </>
  )
}

/** Màn hình thay cho trang khi không mở được danh sách. */
function Blocked({ children }: { children: ReactNode }) {
  return (
    <>
      <PageHeader title="Quán ăn" backHref={placesPaths.home()} />
      <PageBody>{children}</PageBody>
    </>
  )
}

function HomeButton({ variant }: { variant: 'outline' | 'ghost' }) {
  return (
    <Button variant={variant} asChild>
      <AppLink href={placesPaths.home()}>Về trang Quán ăn</AppLink>
    </Button>
  )
}

/** Sang trang Quán ăn với hộp dán link mở sẵn: đó là cách đưa link sửa vào máy này. */
function PasteLinkButton({ variant }: { variant: 'outline' | 'ghost' }) {
  const navigate = useNavigate()
  return (
    <Button variant={variant} onClick={() => void navigate(placesPaths.home(), { state: { pasteLink: true } })}>
      Dán link
    </Button>
  )
}

export interface OwnerGateProps extends OwnerLoadingProps {
  listId: string
  /** Đang xóa danh sách: khóa và dữ liệu biến mất giữa chừng thì giữ màn hình chờ, không báo lỗi. */
  leaving?: boolean
  /** refreshing: đang hỏi lại server, dữ liệu đang có có thể chưa mới nhất. */
  children: (token: string, list: PlaceList, refreshing: boolean) => ReactNode
}

export function OwnerGate({ listId, backHref, skeleton, leaving = false, children }: OwnerGateProps) {
  const goHome = useGoBack(placesPaths.home())
  const { token, query, recovery, retryRecovery } = useOwnerList(listId)
  const saved = useSavedList(listId)
  const auth = useAuth()
  const myLists = useMyLists()
  const forgetList = useForgetList()
  // Bỏ khỏi máy xong thì token mất ngay, trước khi kịp chuyển trang.
  const [forgotten, setForgotten] = useState(false)
  const away = leaving || forgotten
  const loading = <OwnerLoading backHref={backHref} skeleton={skeleton} />

  function forget() {
    setForgotten(true)
    forgetList(listId)
    goHome()
  }

  // Mở bằng tài khoản mà đã đăng xuất hay hết phiên: server sẽ báo không tìm thấy, đừng bảo người dùng xóa đi.
  if (saved && isAccountEntry(saved) && auth.status === 'signed-out' && !query.data && !away) {
    return (
      <Blocked>
        <EmptyState
          icon={<KeyRoundIcon />}
          title="Đăng nhập để mở danh sách"
          description="Danh sách này mở bằng tài khoản của bạn."
          action={<SignInButton />}
          secondaryAction={<HomeButton variant="ghost" />}
        />
      </Blocked>
    )
  }

  if (token === null) {
    // Máy mới: danh sách của tài khoản đang được nạp về.
    if (away || auth.status === 'loading' || myLists.isLoading) return loading
    // Máy chỉ giữ link xem của chính danh sách này, ví dụ địa chỉ trang được chép từ máy của chủ sang.
    const viewToken = saved?.role === 'view' ? saved.token : null
    return (
      <Blocked>
        <EmptyState
          icon={<KeyRoundIcon />}
          title={viewToken ? 'Máy này chỉ có link xem' : 'Máy này chưa có link sửa'}
          description={
            (viewToken ? '' : 'Địa chỉ trang này không chứa khóa, nên chỉ máy đã lưu link sửa mới mở được. ') +
            'Hãy mở link sửa bạn đã cất, hoặc bấm "Dán link" rồi dán nó vào.'
          }
          action={
            viewToken ? (
              <Button variant="outline" asChild>
                <AppLink href={placesPaths.shared(viewToken)}>Mở bằng link xem</AppLink>
              </Button>
            ) : (
              <PasteLinkButton variant="outline" />
            )
          }
          secondaryAction={
            <>
              {viewToken && <PasteLinkButton variant="ghost" />}
              <HomeButton variant="ghost" />
            </>
          }
        />
      </Blocked>
    )
  }

  if (query.error?.code === 'PL_LIST_NOT_FOUND') {
    // Có thể chỉ là link cũ của một lần đổi link sửa bị mất phản hồi: useOwnerList đang hỏi server và tự chuyển sang.
    if (away || recovery === 'checking') return loading
    if (recovery === 'unreachable') {
      return (
        <Blocked>
          <ErrorState
            icon={<WifiOffIcon />}
            title="Chưa kiểm tra được link"
            description="Link sửa có thể vừa được đổi mà app chưa kiểm tra được vì mất kết nối. Kiểm tra mạng rồi thử lại."
            onRetry={retryRecovery}
            action={<HomeButton variant="ghost" />}
          />
        </Blocked>
      )
    }
    return (
      <Blocked>
        <EmptyState
          icon={<LinkIcon />}
          title="Không mở được danh sách"
          description={
            'Link sửa lưu trên máy này không còn dùng được: đã được đổi ở máy khác, hoặc danh sách đã bị xóa. ' +
            'Có link sửa mới thì bấm "Dán link".'
          }
          action={<PasteLinkButton variant="outline" />}
          secondaryAction={
            <>
              <HomeButton variant="ghost" />
              <Button
                variant="ghost"
                className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                onClick={forget}
              >
                Xóa khỏi máy này
              </Button>
            </>
          }
        />
      </Blocked>
    )
  }

  if (!query.data) {
    // Dùng chung màn hình với trang link chia sẻ: app cũ hơn server thì phải tải lại trang, gọi lại không đủ.
    if (query.isError && !query.isFetching) {
      return <SharedLoadFailed error={query.error} onRetry={() => void query.refetch()} />
    }
    return loading
  }

  return children(token, query.data, query.isFetching)
}
