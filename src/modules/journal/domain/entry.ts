/**
 * Logic thuần của Nhật ký: tên thư mục và file trên Drive, dòng ngày và dòng giờ ghi vào Docs, và làm sạch chữ
 * người viết trước khi gửi.
 */
import { APP_TIME_ZONE, formatIsoDate, todayIsoDate } from '@/shared/lib/date'

/** Thư mục gốc trên Drive. Bên trong là <năm>/Tháng <mm>/<dd-mm-yyyy>. */
export const ROOT_FOLDER_NAME = 'Nhật ký'

export interface PendingBlock {
  /** Dòng giờ của đoạn: '21:30' hoặc 'Viết bù 29/12, 08:15'. */
  time: string
  text: string
}

/** Đoạn đã bấm Lưu trên máy, đang chờ lên Drive. */
export interface QueuedBlock extends PendingBlock {
  /** Đã gửi ít nhất một lần mà chưa biết chắc Google đã nhận hay chưa. */
  sent: boolean
}

/** Phần của một ngày còn nằm trên máy: chữ đang gõ và các đoạn chờ lên Drive. */
export interface Draft {
  text: string
  queue: QueuedBlock[]
}

export interface EntryLocation {
  /** '2026', cũng là tên thư mục năm. */
  year: string
  /** '2026-12', dùng để tìm đúng thư mục tháng. */
  month: string
  /** 'Tháng 12'. Luôn hai chữ số để Drive xếp đúng thứ tự (Tháng 02 đứng trước Tháng 10). */
  monthFolderName: string
  /** '26-12-2026' */
  documentName: string
}

/** @param date dạng YYYY-MM-DD đã kiểm tra. */
export function entryLocation(date: string): EntryLocation {
  const [year = '', month = '', day = ''] = date.split('-')
  return { year, month: `${year}-${month}`, monthFolderName: `Tháng ${month}`, documentName: `${day}-${month}-${year}` }
}

export function monthOf(date: string): string {
  return date.slice(0, 7)
}

export function isMonth(value: string | null): value is string {
  return value !== null && /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

export function shiftMonth(month: string, delta: number): string {
  const [year = 0, number = 1] = month.split('-').map(Number)
  const total = year * 12 + (number - 1) + delta
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`
}

/** '2026-02' thành 'Tháng 2, 2026'. */
export function formatMonth(month: string): string {
  const [year, number] = month.split('-')
  return `Tháng ${Number(number)}, ${year}`
}

/** Dòng đầu của file: 'Thứ Bảy, 26 tháng 12, 2026'. */
export function dateTitle(date: string): string {
  return formatIsoDate(date, 'long')
}

const CLOCK = new Intl.DateTimeFormat('en-GB', {
  timeZone: APP_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
})

/** Dòng giờ của một đoạn. Viết cho ngày khác hôm nay thì ghi rõ viết lúc nào. */
export function timeLabel(date: string, now: Date): string {
  const today = todayIsoDate(now)
  const time = CLOCK.format(now)
  if (date === today) return time
  const [, month, day] = today.split('-')
  return `Viết bù ${day}/${month}, ${time}`
}

/** Giờ viết (0-23) đọc từ dòng giờ: '21:30' hay 'Viết bù 29/12, 08:15'. */
export function hourOfLabel(time: string): number {
  return Number(time.slice(-5, -3))
}

/** Google Docs tự bỏ các ký tự này khi chèn. Bỏ trước để vị trí tính theo độ dài chuỗi không bị lệch. */
// oxlint-disable-next-line no-control-regex -- đây chính là các ký tự cần bỏ
const STRIPPED_BY_DOCS = /[\u0000-\u0008\u000C-\u001F\uE000-\uF8FF]/g

export function sanitizeText(raw: string): string {
  return raw.replace(/\r\n?/g, '\n').replace(STRIPPED_BY_DOCS, '').replace(/^\n+/, '').trimEnd()
}

export function countWords(text: string): number {
  return text.split(/\s+/).filter(Boolean).length
}
