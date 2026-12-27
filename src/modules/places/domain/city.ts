/**
 * Tên thành phố: gộp các cách gõ về một tên chuẩn và gợi ý cho ô chọn thành phố.
 * Gộp được thì bộ lọc theo thành phố mới không bị chia đôi giữa "Đà Nẵng", "da nang" và "ĐN".
 */
import { normalizeSearch } from '@/shared/lib/text'
import { cleanText } from '@/modules/places/domain/text'

/** Điểm đến quen gọi, đồng thời là cách viết chuẩn của chúng. Người dùng vẫn gõ được nơi khác. */
export const DESTINATIONS: readonly string[] = [
  'Đà Nẵng',
  'Hội An',
  'Đà Lạt',
  'Huế',
  'TP.HCM',
  'Hà Nội',
  'Nha Trang',
  'Vũng Tàu',
  'Phú Quốc',
  'Quy Nhơn',
  'Phan Thiết',
  'Mũi Né',
  'Hạ Long',
  'Ninh Bình',
  'Sa Pa',
  'Hải Phòng',
  'Cần Thơ',
  'Phú Yên',
  'Buôn Ma Thuột',
  'Pleiku',
  'Đồng Hới',
  'Phong Nha',
  'Hà Giang',
  'Mộc Châu',
  'Tam Đảo',
  'Cát Bà',
  'Côn Đảo',
  'Lý Sơn',
  'Hà Tiên',
  'Châu Đốc',
  'Mỹ Tho',
  'Bến Tre',
  'Tây Ninh',
  'Biên Hòa',
  'Vinh',
  'Thanh Hóa',
  'Cao Bằng',
  'Lạng Sơn',
]

/** Bỏ dấu, hoa thường, khoảng trắng và dấu câu: "TP. HCM", "tp.hcm" và "tphcm" là một. */
function plainKey(text: string): string {
  return normalizeSearch(text).replace(/[^\p{L}\p{N}]+/gu, '')
}

/** Tên gọi khác, khóa theo plainKey. Cách viết chỉ lệch dấu hay khoảng trắng thì plainKey đã lo. */
const ALIASES: ReadonlyMap<string, string> = new Map(
  Object.entries({
    dn: 'Đà Nẵng',
    hn: 'Hà Nội',
    sg: 'TP.HCM',
    saigon: 'TP.HCM',
    hcm: 'TP.HCM',
    hcmc: 'TP.HCM',
    hochiminh: 'TP.HCM',
    hochiminhcity: 'TP.HCM',
    tphochiminh: 'TP.HCM',
    thanhphohochiminh: 'TP.HCM',
  }),
)

/** Khóa nhận diện một thành phố: hai cách gọi cùng khóa là cùng một nơi. */
export function cityKey(city: string): string {
  const key = plainKey(city)
  const alias = ALIASES.get(key)
  return alias === undefined ? key : plainKey(alias)
}

/**
 * Tên chuẩn của thành phố người dùng gõ: điểm đến quen gọi (kể cả tên gọi khác), rồi tới cách viết đã dùng trong
 * danh sách (known), cuối cùng giữ chữ đã gõ sau khi gộp khoảng trắng.
 */
export function canonicalCity(input: string, known: readonly string[] = []): string {
  const text = cleanText(input).replace(/\s+/g, ' ')
  const key = cityKey(text)
  if (key === '') return text
  const same = (city: string) => cityKey(city) === key
  return DESTINATIONS.find(same) ?? known.find(same) ?? text
}

/**
 * Gợi ý cho ô chọn thành phố. Chưa gõ gì thì liệt kê hết, thành phố đã dùng đứng trước. Đang gõ thì xếp theo độ khớp:
 * trùng hẳn, khớp từ đầu (tính cả tên gọi khác), rồi khớp ở giữa. Không khớp gì thì rỗng.
 */
export function citySuggestions(query: string, known: readonly string[]): string[] {
  const cities = new Map<string, string>()
  for (const city of [...known, ...DESTINATIONS]) {
    const key = cityKey(city)
    if (key !== '' && !cities.has(key)) cities.set(key, canonicalCity(city))
  }

  const needle = plainKey(query)
  if (needle === '') return [...cities.values()]

  const exact = cityKey(query)
  const aliasKeys = new Set<string>()
  for (const [alias, city] of ALIASES) {
    if (alias.startsWith(needle)) aliasKeys.add(plainKey(city))
  }

  const ranked: { city: string; rank: number }[] = []
  for (const [key, city] of cities) {
    if (key === exact) ranked.push({ city, rank: 0 })
    else if (key.startsWith(needle) || aliasKeys.has(key)) ranked.push({ city, rank: 1 })
    else if (key.includes(needle)) ranked.push({ city, rank: 2 })
  }
  // sort ổn định: cùng hạng thì giữ thứ tự thành phố đã dùng rồi tới điểm đến.
  return ranked.sort((a, b) => a.rank - b.rank).map((entry) => entry.city)
}
