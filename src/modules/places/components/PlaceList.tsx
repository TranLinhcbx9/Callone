import type { ReactNode } from 'react'
import { EyeOffIcon, SearchXIcon, UtensilsIcon } from 'lucide-react'
import { StarRating } from '@/modules/places/components/StarRating'
import { RATING_LABEL, STARS_NOTE, priceLabel, visitedLabel } from '@/modules/places/components/labels'
import type { Place, PlaceStatus, Role } from '@/modules/places/domain/types'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ListGroup } from '@/shared/ui/ListRow'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

export interface PlaceListProps {
  /** Đã lọc và sắp: filterPlaces rồi sortForOwner hoặc sortForViewer. */
  places: readonly Place[]
  role: Role
  /** Số quán của phần đang xem trước khi tìm và lọc: phân biệt "chưa có quán" với "lọc không ra". */
  totalCount: number
  /** Tab đang mở của chủ, để câu trạng thái trống đúng. */
  status?: PlaceStatus | null
  getHref: (place: Place) => string
  onClearFilters?: () => void
  /** Nút trong trạng thái trống của chủ. Nếu trang đã có nút nổi "Thêm quán" thì bỏ trống hoặc ẩn nút nổi. */
  emptyAction?: ReactNode
}

function emptyText(role: Role, status: PlaceStatus | null): { title: string; description: string } {
  if (role === 'view') {
    return { title: 'Chưa có quán nào', description: 'Quán đã ăn mà chủ danh sách chia sẻ sẽ hiện ở đây.' }
  }
  if (status === 'want') {
    return { title: 'Chưa có quán muốn thử', description: 'Gặp quán muốn ghé thì thêm vào, ăn rồi chuyển sang Đã ăn.' }
  }
  return {
    title: status === 'eaten' ? 'Chưa có quán đã ăn' : 'Chưa có quán nào',
    description: 'Thêm quán đầu tiên, chỉ cần tên và thành phố.',
  }
}

function PlaceRow({ place, role, href }: { place: Place; role: Role; href: string }) {
  const price = priceLabel(place.priceBand)
  const where = [place.city, visitedLabel(place.visitedMonth)].filter(Boolean).join(' · ')

  return (
    <div role="listitem">
      <AppLink
        href={href}
        className="flex min-h-14 w-full flex-col gap-0.5 px-4 py-3 transition-colors duration-150 outline-none hover:bg-accent/60 focus-visible:bg-accent/60 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:ring-inset active:bg-accent"
      >
        <span className="flex items-start gap-3">
          <span className="line-clamp-2 min-w-0 flex-1 text-body leading-snug font-medium break-words">{place.name}</span>
          <StarRating value={place.rating} label={RATING_LABEL[role]} className="mt-0.5" />
        </span>
        {(price || place.dish) && (
          <span className="flex items-center gap-3 text-small text-muted-foreground">
            {/* Giá đứng trước và không bị cắt, tên món dài thì nhường chỗ. */}
            {price && <span className="tnum shrink-0">{price}</span>}
            {place.dish && (
              <span className="flex min-w-0 items-center gap-1">
                <UtensilsIcon className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="sr-only">Món nên gọi:</span>
                <span className="min-w-0 truncate">{place.dish}</span>
              </span>
            )}
          </span>
        )}
        <span className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
          <span className="tnum min-w-0 truncate">{where}</span>
          {role === 'edit' && place.hidden && (
            <Badge variant="secondary">
              <EyeOffIcon aria-hidden="true" />
              Đang ẩn
            </Badge>
          )}
        </span>
      </AppLink>
    </div>
  )
}

/** Danh sách quán: tên, điểm của chủ, giá, món nên gọi, thành phố và tháng ăn gần nhất. */
export function PlaceList({
  places,
  role,
  totalCount,
  status = null,
  getHref,
  onClearFilters,
  emptyAction,
}: PlaceListProps) {
  if (totalCount === 0) {
    return (
      <EmptyState
        icon={<UtensilsIcon />}
        {...emptyText(role, status)}
        action={role === 'edit' ? emptyAction : undefined}
      />
    )
  }
  if (places.length === 0) {
    return (
      <EmptyState
        icon={<SearchXIcon />}
        title="Không có quán nào khớp"
        description="Thử bỏ bớt bộ lọc hoặc tìm bằng từ khác."
        action={
          onClearFilters && (
            <Button variant="outline" onClick={onClearFilters}>
              Bỏ lọc
            </Button>
          )
        }
      />
    )
  }

  const rated = places.some((place) => place.rating !== null)
  return (
    <div className="flex flex-col gap-2">
      <p className="px-1 text-caption text-muted-foreground">
        <span className="tnum">{places.length}</span> quán.{rated && ` ${STARS_NOTE[role]}`}
      </p>
      <ListGroup>
        {places.map((place) => (
          <PlaceRow key={place.id} place={place} role={role} href={getHref(place)} />
        ))}
      </ListGroup>
    </div>
  )
}

/** Khung xương cùng hình với danh sách, để trang không nhảy khi dữ liệu về. */
export function PlaceListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div aria-hidden="true" className="flex flex-col gap-2">
      <Skeleton className="ml-1 h-3.5 w-48" />
      <div className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-card shadow-xs">
        {Array.from({ length: rows }, (_, row) => (
          <div key={row} className="flex flex-col gap-2 px-4 py-3.5">
            <div className="flex justify-between gap-3">
              <Skeleton className="h-4 w-2/5" />
              <Skeleton className="h-3.5 w-20" />
            </div>
            <Skeleton className="h-3.5 w-3/5" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  )
}
