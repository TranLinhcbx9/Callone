import { LocateFixedIcon, MapPinCheckIcon } from 'lucide-react'
import { MAX_LOCATION_ACCURACY_M, type LocationState } from '@/modules/places/components/location'
import { viewOnMapsUrl } from '@/modules/places/domain/mapsLinks'
import { AppLink } from '@/shared/ui/AppLink'
import { Notice } from '@/shared/ui/Notice'
import { Spinner } from '@/shared/ui/Spinner'
import { Button } from '@/shared/ui/button'

export interface LocationFieldProps {
  /** Tọa độ đang ghi trong bản nháp. */
  lat: number | null
  lng: number | null
  location: LocationState
  /** Lấy vị trí. Không truyền (máy không hỗ trợ) thì không có nút lấy. */
  onLocate?: () => void
  /** Bỏ kết quả đang hiện, đưa location về idle. */
  onReset: () => void
  /** Người dùng đã xác nhận điểm này. */
  onUse: (lat: number, lng: number) => void
  onClear: () => void
}

const formatPoint = (lat: number, lng: number) => `${lat.toFixed(5)}, ${lng.toFixed(5)}`

/** Sáu số lẻ là khoảng 0,1 m, đủ cho chỉ đường và không kéo theo đuôi số vô nghĩa. */
const round = (value: number) => Math.round(value * 1e6) / 1e6

const SHARED_NOTE = 'Người xem link cũng thấy điểm này.'

function LocationBody({ lat, lng, location, onLocate, onReset, onUse, onClear }: LocationFieldProps) {
  if (location.status === 'locating') {
    return (
      <Button type="button" variant="outline" disabled>
        <Spinner />
        Đang lấy vị trí…
      </Button>
    )
  }

  if (location.status === 'found') {
    const precise = location.accuracy <= MAX_LOCATION_ACCURACY_M
    return (
      <div className="flex w-full flex-col items-start gap-2 rounded-xl border border-border bg-card p-4 shadow-xs">
        <div>
          <p className="tnum text-body font-medium">{formatPoint(location.lat, location.lng)}</p>
          <p className="text-small text-muted-foreground">Sai số khoảng {Math.ceil(location.accuracy)} m</p>
        </div>
        {precise ? (
          <>
            <AppLink
              // Không có tên và địa chỉ thì viewOnMapsUrl tìm đúng chuỗi tọa độ này.
              href={viewOnMapsUrl({ name: `${location.lat},${location.lng}`, address: null, city: '', mapsUrl: null })}
              className="inline-flex min-h-10 items-center text-small font-medium text-primary underline-offset-4 hover:underline"
            >
              Xem điểm này trên Google Maps
            </AppLink>
            <p className="text-small text-muted-foreground">{SHARED_NOTE}</p>
          </>
        ) : (
          <Notice tone="warning" className="self-stretch">
            Sai số trên {MAX_LOCATION_ACCURACY_M} m nên chưa nhận. Ra chỗ thoáng rồi thử lại.
          </Notice>
        )}
        <div className="flex flex-wrap gap-2">
          {precise ? (
            <Button type="button" variant="soft" onClick={() => onUse(round(location.lat), round(location.lng))}>
              Dùng vị trí này
            </Button>
          ) : (
            onLocate && (
              <Button type="button" variant="outline" onClick={onLocate}>
                Thử lại
              </Button>
            )
          )}
          <Button type="button" variant="ghost" onClick={onReset}>
            Bỏ
          </Button>
        </div>
      </div>
    )
  }

  if (location.status === 'error') {
    return (
      <>
        <Notice tone="warning" className="self-stretch">
          {location.message}
        </Notice>
        <div className="flex flex-wrap gap-2">
          {onLocate && (
            <Button type="button" variant="outline" onClick={onLocate}>
              Thử lại
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onReset}>
            Bỏ
          </Button>
        </div>
      </>
    )
  }

  if (lat !== null && lng !== null) {
    return (
      <>
        <div className="flex w-full items-center gap-3 rounded-lg border border-border bg-muted/50 px-3 py-2">
          <MapPinCheckIcon className="size-4 shrink-0 text-positive" aria-hidden="true" />
          <p className="min-w-0 flex-1 text-small">
            Đã ghi vị trí <span className="tnum text-muted-foreground">{formatPoint(lat, lng)}</span>
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {onLocate && (
            <Button type="button" variant="outline" onClick={onLocate}>
              Lấy lại
            </Button>
          )}
          <Button type="button" variant="ghost" onClick={onClear}>
            Bỏ vị trí
          </Button>
        </div>
        <p className="text-small text-muted-foreground">{SHARED_NOTE}</p>
      </>
    )
  }

  if (!onLocate) return null

  return (
    <>
      <Button type="button" variant="outline" onClick={onLocate}>
        <LocateFixedIcon />
        Mình đang ở đây
      </Button>
      <p className="text-small text-muted-foreground">
        Đang ở quán thì ghi tọa độ để chỉ đường đúng chỗ. {SHARED_NOTE}
      </p>
    </>
  )
}

/** "Mình đang ở đây": lấy tọa độ, hiện điểm và sai số để xác nhận rồi mới ghi vào bản nháp. */
export function LocationField(props: LocationFieldProps) {
  // Vùng thông báo luôn có mặt, để trình đọc màn hình đọc được kết quả khi nó xuất hiện.
  return (
    <div aria-live="polite" className="flex flex-col items-start gap-2">
      <LocationBody {...props} />
    </div>
  )
}
