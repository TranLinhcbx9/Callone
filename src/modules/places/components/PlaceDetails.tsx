import type { ReactNode } from 'react'
import { EyeOffIcon, MapIcon, NavigationIcon, SendIcon } from 'lucide-react'
import { MapCard } from '@/modules/places/components/MapCard'
import { StarRating } from '@/modules/places/components/StarRating'
import { RATING_LABEL, STARS_NOTE, STATUS_OPTIONS, mealTimeLabel, priceLabel } from '@/modules/places/components/labels'
import { formatVisitedMonth } from '@/modules/places/domain/form'
import { directionsUrl, viewOnMapsUrl } from '@/modules/places/domain/mapsLinks'
import type { Place, Role } from '@/modules/places/domain/types'
import { AppLink } from '@/shared/ui/AppLink'
import { Section } from '@/shared/ui/Section'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'

/** Một dòng thông tin, bỏ qua khi chủ không ghi. Chữ dài không có dấu cách vẫn phải xuống dòng ở màn 360px. */
function Detail({ term, children }: { term: string; children: ReactNode }) {
  if (!children) return null
  return (
    <div>
      <dt className="text-small text-muted-foreground">{term}</dt>
      <dd className="text-body whitespace-pre-line [overflow-wrap:anywhere]">{children}</dd>
    </div>
  )
}

export interface PlaceDetailsProps {
  place: Place
  role: Role
  /** "Gửi quán này": trang gửi link xem mở thẳng quán. Chỉ hiện với quán đã ăn và không ẩn. */
  onSend?: () => void
  onConfirmCard?: () => void
  onHideCard?: () => void
  /** Đang ghi "Đúng quán" hay "Ẩn thẻ". */
  isSavingCard?: boolean
}

/** Trang một quán: chữ chủ danh sách ghi ở trên, phần của Google tách riêng ở dưới. */
export function PlaceDetails({ place, role, onSend, onConfirmCard, onHideCard, isSavingCard }: PlaceDetailsProps) {
  const owner = role === 'edit'
  const sendable = place.status === 'eaten' && !place.hidden
  const month = place.visitedMonth === null ? null : formatVisitedMonth(place.visitedMonth)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
          <div>
            <h2 className="text-headline font-semibold [overflow-wrap:anywhere]">{place.name}</h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-small text-muted-foreground">
              <span className="[overflow-wrap:anywhere]">{place.city}</span>
              {owner && (
                <Badge variant="secondary">
                  {STATUS_OPTIONS.find((option) => option.value === place.status)?.label}
                </Badge>
              )}
              {owner && place.hidden && (
                <Badge variant="secondary">
                  <EyeOffIcon aria-hidden="true" />
                  Đang ẩn
                </Badge>
              )}
            </div>
          </div>

          {place.rating !== null && (
            <div className="flex flex-col gap-1">
              <StarRating value={place.rating} size="md" label={RATING_LABEL[role]} />
              <p className="text-caption text-muted-foreground">{STARS_NOTE[role]}</p>
            </div>
          )}

          <dl className="flex flex-col gap-3 empty:hidden">
            <Detail term="Món nên gọi">{place.dish}</Detail>
            <Detail term="Mức giá một người">{priceLabel(place.priceBand)}</Detail>
            <Detail term="Buổi">{mealTimeLabel(place.mealTimes)}</Detail>
            <Detail term="Tháng ăn gần nhất">{month}</Detail>
            <Detail term="Địa chỉ">{place.address}</Detail>
            <Detail term="Ghi chú">{place.note}</Detail>
          </dl>

          {place.tags.length > 0 && (
            <ul aria-label="Nhãn" className="flex flex-wrap gap-1.5">
              {place.tags.map((tag) => (
                <li key={tag} className="max-w-full">
                  <Badge variant="outline" className="max-w-full">
                    <span className="truncate">{tag}</span>
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>

        {onSend && sendable && (
          <Button type="button" variant="outline" onClick={onSend}>
            <SendIcon />
            Gửi quán này
          </Button>
        )}
      </div>

      <Section title="Google Maps">
        {/* Xếp dọc ở điện thoại: hai nút nằm ngang không đủ chỗ cho chữ ở màn 360px. */}
        <div className="flex flex-col gap-2 sm:flex-row">
          <Button asChild size="lg" className="sm:flex-1">
            <AppLink href={viewOnMapsUrl(place)}>
              <MapIcon />
              Xem trên Google Maps
            </AppLink>
          </Button>
          <Button asChild size="lg" variant="outline" className="sm:flex-1">
            <AppLink href={directionsUrl(place)}>
              <NavigationIcon />
              Chỉ đường
            </AppLink>
          </Button>
        </div>
        <MapCard
          className="mt-1"
          place={place}
          canEdit={owner}
          onConfirm={onConfirmCard}
          onHide={onHideCard}
          isSaving={isSavingCard}
        />
      </Section>
    </div>
  )
}
