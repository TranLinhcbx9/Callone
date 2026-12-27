import { useCallback, useState } from 'react'
import { CheckIcon, EyeIcon, EyeOffIcon, XIcon } from 'lucide-react'
import { cardScale, embedUrl } from '@/modules/places/domain/mapsLinks'
import type { Place } from '@/modules/places/domain/types'
import { cn } from '@/shared/lib/utils'
import { Spinner } from '@/shared/ui/Spinner'
import { Button } from '@/shared/ui/button'

export interface MapCardProps {
  place: Pick<Place, 'name' | 'address' | 'city' | 'mapCardOk'>
  /** Chủ danh sách: được xem thử, xác nhận đúng quán và ẩn thẻ. */
  canEdit: boolean
  /** "Đúng quán": setMapCard(true). */
  onConfirm?: () => void
  /** "Ẩn thẻ": setMapCard(false). */
  onHide?: () => void
  isSaving?: boolean
  className?: string
}

/** Đo bề rộng thật của cột để dựng khung đúng cỡ, đo lại khi xoay máy hay đổi cỡ cửa sổ. */
function useWidth() {
  const [width, setWidth] = useState(0)
  const ref = useCallback((node: HTMLDivElement | null) => {
    if (!node) return
    setWidth(node.clientWidth)
    const observer = new ResizeObserver(() => setWidth(node.clientWidth))
    observer.observe(node)
    return () => observer.disconnect()
  }, [])
  return [ref, width] as const
}

/**
 * Khung Google Maps không cần key. Google chỉ hiện sao khi khung rộng từ khoảng 400px, nên dựng khung lớn rồi thu
 * nhỏ bằng CSS cho vừa cột. App không đọc và không lưu gì bên trong.
 */
function MapFrame({ src, title }: { src: string; title: string }) {
  const [ref, width] = useWidth()
  const { frameWidth, frameHeight, scale, height } = cardScale(width)

  return (
    <div ref={ref} className="relative w-full overflow-hidden rounded-xl bg-muted ring-1 ring-border" style={{ height }}>
      {width > 0 && (
        <iframe
          // Khung mới cho địa chỉ mới: đổi src của khung cũ sẽ thêm một mục vào lịch sử, nút Back bị kẹt.
          key={src}
          src={src}
          title={title}
          // Không đặt referrerpolicy: đường dẫn trang có thể chứa token, chính sách no-referrer của app phải được áp.
          sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
          loading="lazy"
          className="absolute top-0 left-0 max-w-none border-0"
          style={{ width: frameWidth, height: frameHeight, transform: `scale(${scale})`, transformOrigin: '0 0' }}
        />
      )}
    </div>
  )
}

/**
 * Thẻ Google Maps của một quán. Chủ xem thử rồi chọn "Đúng quán" thì thẻ mới hiện cho người xem; đã bật thì
 * vẫn ẩn lại được, vì Google có thể đổi sang quán khác cho cùng một chuỗi tìm.
 */
export function MapCard({ place, canEdit, onConfirm, onHide, isSaving, className }: MapCardProps) {
  const src = embedUrl(place)
  // Nhớ theo địa chỉ khung: sửa tên, địa chỉ hay thành phố thì phải bấm xem thử lại.
  const [previewed, setPreviewed] = useState<string | null>(null)
  const [rejected, setRejected] = useState<string | null>(null)

  if (src === null) {
    return canEdit ? (
      <div className={className}>
        <p className="text-small text-muted-foreground">
          Thêm địa chỉ cho quán thì bật được thẻ Google Maps để xem đánh giá ngay tại đây.
        </p>
      </div>
    ) : null
  }

  const confirmed = place.mapCardOk
  if (!confirmed && !canEdit) return null

  if (!confirmed && previewed !== src) {
    return (
      <div className={cn('flex flex-col items-start gap-2', className)}>
        <Button type="button" variant="outline" onClick={() => setPreviewed(src)}>
          <EyeIcon />
          Xem thử thẻ
        </Button>
        <p className="text-small text-muted-foreground">
          {rejected === src
            ? 'Đã bỏ thẻ này. Sửa tên hoặc địa chỉ cho rõ hơn rồi xem lại.'
            : 'Google có thể hiện nhầm quán. Bạn xem đúng thì người xem link mới thấy thẻ.'}
        </p>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <MapFrame src={src} title={`Thẻ Google Maps của ${place.name}`} />
      <p className="text-small text-muted-foreground">
        Thẻ do Google hiển thị. Xem tên trên thẻ có đúng quán không.
      </p>
      {canEdit &&
        (confirmed ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-small text-muted-foreground">Thẻ đang bật, ai xem được quán này cũng thấy.</p>
            <Button
              type="button"
              variant="ghost"
              disabled={isSaving}
              onClick={() => {
                // Thu thẻ lại luôn, không quay về bước "Đúng quán / Sai quán".
                setPreviewed(null)
                onHide?.()
              }}
            >
              {isSaving ? <Spinner /> : <EyeOffIcon />}
              Ẩn thẻ
            </Button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => {
                setPreviewed(null)
                setRejected(src)
              }}
            >
              <XIcon />
              Sai quán
            </Button>
            <Button type="button" variant="soft" disabled={isSaving} onClick={onConfirm}>
              {isSaving ? <Spinner /> : <CheckIcon />}
              Đúng quán
            </Button>
          </div>
        ))}
    </div>
  )
}
