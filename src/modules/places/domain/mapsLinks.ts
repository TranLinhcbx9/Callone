/**
 * Các URL Google Maps dựng từ dữ liệu của quán: xem, chỉ đường và khung nhúng không cần key.
 * Tên và địa chỉ là chữ người dùng gõ nên luôn đi qua encodeURIComponent.
 */
import { isPlaceLink } from '@/modules/places/domain/mapsUrl'
import type { Place } from '@/modules/places/domain/types'

const SEARCH_URL = 'https://www.google.com/maps/search/?api=1&query='
const DIRECTIONS_URL = 'https://www.google.com/maps/dir/?api=1&destination='
const EMBED_URL = 'https://www.google.com/maps/embed?origin=mfe&pb=!1m2!2m1!1s'

/** Google chỉ hiện sao khi khung rộng từ khoảng 400px. */
const CARD_SIZE = 400

/** Chuỗi tìm quán: "tên, địa chỉ, thành phố", bỏ phần không có. */
export function placeQuery(p: Pick<Place, 'name' | 'address' | 'city'>): string {
  return [p.name, p.address, p.city]
    .map((part) => part?.trim() ?? '')
    .filter((part) => part !== '')
    .join(', ')
}

/**
 * Link chủ đã dán nếu còn dùng được, không thì tìm theo tên, địa chỉ, thành phố. Server chỉ chặn một dạng link chỉ
 * đường, nên trước khi mở trên máy người xem phải lọc lại ở đây.
 */
export function viewOnMapsUrl(p: Pick<Place, 'name' | 'address' | 'city' | 'mapsUrl'>): string {
  if (p.mapsUrl !== null && isPlaceLink(p.mapsUrl)) return p.mapsUrl
  return SEARCH_URL + encodeURIComponent(placeQuery(p))
}

/** Chỉ đường tới tọa độ đã lưu, không có thì tới tên, địa chỉ, thành phố. Không bao giờ kèm điểm xuất phát. */
export function directionsUrl(p: Pick<Place, 'name' | 'address' | 'city' | 'lat' | 'lng'>): string {
  const destination = p.lat !== null && p.lng !== null ? `${p.lat},${p.lng}` : placeQuery(p)
  return DIRECTIONS_URL + encodeURIComponent(destination)
}

/** Địa chỉ khung thẻ Google Maps, chỉ có khi quán có địa chỉ. */
export function embedUrl(p: Pick<Place, 'name' | 'address' | 'city'>): string | null {
  if (!p.address?.trim()) return null
  // "!" là dấu ngăn trường trong pb và encodeURIComponent không mã hóa nó, nên phải bỏ.
  return EMBED_URL + encodeURIComponent(placeQuery(p).replaceAll('!', ''))
}

/**
 * Cỡ khung và tỉ lệ thu nhỏ cho một cột rộng columnWidth px: dựng khung tối thiểu 400×400 rồi scale cho vừa cột.
 * height là chiều cao thật sau khi thu nhỏ, để chừa đúng chỗ.
 */
export function cardScale(columnWidth: number): {
  frameWidth: number
  frameHeight: number
  scale: number
  height: number
} {
  // Chưa đo được cột (0 hoặc NaN) thì tỉ lệ 0.
  const width = columnWidth > 0 ? columnWidth : 0
  const frameWidth = Math.max(width, CARD_SIZE)
  const scale = width / frameWidth
  return { frameWidth, frameHeight: CARD_SIZE, scale, height: CARD_SIZE * scale }
}
