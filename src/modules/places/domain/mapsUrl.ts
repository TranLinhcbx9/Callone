/**
 * Link Google Maps hợp lệ (docs/contracts/places-api.md mục 6). Database áp cùng luật này; client kiểm thêm một lần
 * bằng new URL() vì link sẽ được đặt vào href, kể cả trên máy người xem. Sửa isValidMapsUrl thì sửa cả SQL, hợp đồng
 * và test. Riêng isDirectionsLink là lớp chặn thêm, chỉ có ở client.
 */
import { BLANK_CHARS, charLength } from '@/modules/places/domain/text'

const MAX_LENGTH = 1000

/** Không được có ở bất kỳ đâu trong link: ký tự trắng, ký tự điều khiển, dấu gạch ngược, dấu #. */
const FORBIDDEN = new RegExp(`[\\p{Cc}${BLANK_CHARS}\\\\#]`, 'u')

/** Chỗ ngắt từ trong đoạn dán, cùng các ký tự mà link không được chứa. */
const BREAKS = new RegExp(`[\\p{Cc}${BLANK_CHARS}]+`, 'u')

type PathRule = (path: string) => boolean

const isShortCode: PathRule = (path) => /^\/[A-Za-z0-9_-]+$/.test(path)
const isOldShortCode: PathRule = (path) => /^\/maps\/[A-Za-z0-9_-]+$/.test(path)
const isMapsPath: PathRule = (path) => path === '/maps' || path.startsWith('/maps/')
const isMapsHostPath: PathRule = (path) => path === '/' || isMapsPath(path)

/** Đúng các host được phép (viết thường, không cổng, không userinfo) và đường dẫn mỗi host nhận. */
const HOSTS: ReadonlyMap<string, PathRule> = new Map([
  ['maps.app.goo.gl', isShortCode],
  ['goo.gl', isOldShortCode],
  ['maps.google.com', isMapsHostPath],
  ['maps.google.com.vn', isMapsHostPath],
  ['www.google.com', isMapsPath],
  ['google.com', isMapsPath],
  ['www.google.com.vn', isMapsPath],
  ['google.com.vn', isMapsPath],
])

/** "." và "..", kể cả viết %2e: trình duyệt rút gọn chúng nên đường dẫn thật có thể thoát khỏi /maps. */
function isDotSegment(segment: string): boolean {
  const plain = segment.replace(/%2e/gi, '.')
  return plain === '.' || plain === '..'
}

function isAllowedPath(host: string, path: string): boolean {
  const rule = HOSTS.get(host)
  if (!rule) return false
  // Link chỉ đường lộ điểm xuất phát của chủ danh sách.
  if (path.startsWith('/maps/dir')) return false
  if (path.split('/').some(isDotSegment)) return false
  return rule(path)
}

export function isValidMapsUrl(url: string): boolean {
  if (charLength(url) > MAX_LENGTH || FORBIDDEN.test(url)) return false

  // Ngay sau host phải là "/" hoặc "?"; "@" và ":" rơi vào phần host nên không khớp danh sách.
  const match = /^https:\/\/([^/?]+)([/?].*)$/.exec(url)
  if (!match) return false
  const [, host = '', rest = ''] = match
  const path = rest.startsWith('/') ? (rest.split('?', 1)[0] ?? '') : '/'
  if (!isAllowedPath(host, path)) return false

  // Trình duyệt phải hiểu link đúng như ta vừa đọc.
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  return (
    parsed.protocol === 'https:' &&
    parsed.hostname === host &&
    parsed.username === '' &&
    parsed.password === '' &&
    parsed.port === '' &&
    isAllowedPath(host, parsed.pathname)
  )
}

/** Tên tham số mang điểm đi và điểm đến của link chỉ đường kiểu cũ. */
const ROUTE_PARAMS: ReadonlySet<string> = new Set(['saddr', 'daddr'])

/**
 * Link chỉ đường mà luật theo đường dẫn để lọt: kiểu cũ ?saddr=…&daddr=…, hoặc "/maps/dir" viết bằng "//" hay %xx.
 * Nó lộ điểm xuất phát của chủ danh sách cho mọi người xem, nên không nhận khi dán và đã lỡ lưu thì không mở.
 */
export function isDirectionsLink(url: string): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  // searchParams đã giải mã tên tham số; giá trị (ví dụ ?q=saddr) thì không xét.
  if ([...parsed.searchParams.keys()].some((name) => ROUTE_PARAMS.has(name.toLowerCase()))) return true
  // Giải mã từng %xx (không dùng decodeURIComponent vì nó ném lỗi với chuỗi hỏng) rồi mới gộp gạch chéo, để
  // "/maps/%2Fdir" cũng hiện ra là "/maps/dir".
  const path = parsed.pathname
    .replace(/%([0-9a-f]{2})/gi, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/\/{2,}/g, '/')
  return path.toLowerCase().startsWith('/maps/dir')
}

/** Link quán dùng được: hợp lệ và không phải chỉ đường. Cả lúc dán lẫn lúc đặt vào href đều phải qua đây. */
export function isPlaceLink(url: string): boolean {
  return isValidMapsUrl(url) && !isDirectionsLink(url)
}

const BRACKETS: Readonly<Record<string, string>> = { ')': '(', ']': '[', '}': '{' }

const count = (text: string, char: string) => text.split(char).length - 1

/** Bỏ dấu câu dính sau link trong câu chat. Ngoặc đóng chỉ bỏ khi thừa, vì tên quán trong link có thể có ngoặc. */
function trimPunctuation(url: string): string {
  let result = url
  for (;;) {
    let next = result
      .replace(/[,;:!?'"”’»…>]+$/, '')
      // Dấu chấm ngay sau "/" là một phần đường dẫn (đoạn "." hoặc ".."), không phải dấu câu.
      // Không dùng lookbehind: Safari trước 16.4 không đọc được.
      .replace(/([^/.])\.+$/, '$1')
    const last = next.slice(-1)
    const open = BRACKETS[last]
    if (open !== undefined && count(next, last) > count(next, open)) next = next.slice(0, -1)
    if (next === result) return result
    result = next
  }
}

/**
 * Lấy link quán đầu tiên từ thứ người dùng dán: link trần hoặc cả đoạn chia sẻ của app Maps (tên, địa chỉ, link
 * ngắn). Bỏ qua link chỉ đường. Không có link dùng được thì null.
 */
export function extractMapsUrl(text: string): string | null {
  const words = text.split(BREAKS).filter((word) => word !== '')

  // Cả đoạn dán đúng là một link hợp lệ thì giữ nguyên từng ký tự, để mở quán ra sửa rồi lưu không đổi link.
  const [only = ''] = words
  if (words.length === 1 && isPlaceLink(only)) return only

  for (const word of words) {
    // Link có thể dính liền chữ phía trước ("Địa chỉ:https://..."). Lấy từ scheme đầu tiên để không moi ra
    // link nằm trong tham số của một link khác.
    const start = word.search(/https?:\/\//)
    if (start === -1) continue
    const url = trimPunctuation(word.slice(start))
    if (isPlaceLink(url)) return url
  }
  return null
}
