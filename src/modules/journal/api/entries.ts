/**
 * Nhật ký trên Drive: Nhật ký/<năm>/Tháng <mm>/<dd-mm-yyyy>, mỗi ngày một Google Docs, mỗi lần lưu nối thêm một
 * đoạn vào cuối, không bao giờ ghi đè.
 *
 * App tìm thư mục và file bằng nhãn ẩn (appProperties) chứ không theo tên hay vị trí, nên người dùng đổi tên hay
 * dời thư mục "Nhật ký" đi chỗ khác thì app vẫn tìm ra, không tạo bản trùng.
 */
import type { DocContent, Docs } from '@/modules/journal/api/docs'
import type { AppProperties, Drive, DriveFile } from '@/modules/journal/api/drive'
import { appendRequests, containsBlock, toBlocks, type Block } from '@/modules/journal/domain/document'
import {
  countWords,
  dateTitle,
  entryLocation,
  hourOf,
  ROOT_FOLDER_NAME,
  sanitizeText,
  timeLabel,
  type PendingBlock,
} from '@/modules/journal/domain/entry'
import { isIsoDate } from '@/shared/lib/date'

export interface Google {
  drive: Drive
  docs: Docs
}

/** Id file của từng ngày, nhớ trên máy: tìm kiếm của Drive có thể chưa thấy file vừa tạo. */
export interface KnownFiles {
  get(date: string): string | null
  set(date: string, id: string): void
}

export interface DayEntry {
  /** Ngày này đã có file trên Drive chưa. */
  exists: boolean
  link: string | null
  blocks: Block[]
}

export interface EntrySummary {
  date: string
  /** Số chữ đã viết qua app (không tính chữ gõ thẳng trong Docs). */
  words: number
  /** Giờ của các lần lưu gần nhất. */
  hours: number[]
}

export interface SaveInput {
  date: string
  text: string
  /** Đoạn đã gửi ở lần lưu trước mà chưa biết kết quả. */
  attempt: PendingBlock | null
  now: Date
}

export interface SaveResult {
  /** already-saved: lần trước thật ra đã tới. needs-trim: đã tới, nhưng người viết sửa đoạn đó nên không tự nối. */
  status: 'saved' | 'already-saved' | 'needs-trim'
  entry: DayEntry
}

const MAX_HOURS = 30

const ROOT: AppProperties = { calloneKind: 'journal-root' }
const yearFolder = (year: string): AppProperties => ({ calloneKind: 'journal-year', calloneYear: year })
const monthFolder = (month: string): AppProperties => ({ calloneKind: 'journal-month', calloneMonth: month })
const entryFile = (date: string): AppProperties => ({ calloneKind: 'journal-entry', calloneDate: date })

async function findOrCreateFolder(
  drive: Drive,
  name: string,
  parentId: string | null,
  properties: AppProperties,
): Promise<string> {
  const [found] = await drive.search(properties)
  return found ? found.id : (await drive.createFolder(name, parentId, properties)).id
}

async function findOrCreateMonthFolder(drive: Drive, date: string): Promise<string> {
  const { year, month, monthFolderName } = entryLocation(date)
  // Phần lớn lần lưu đầu ngày thì thư mục tháng đã có: tìm nó trước, chỉ tốn một lần gọi.
  const [found] = await drive.search(monthFolder(month))
  if (found) return found.id
  const rootId = await findOrCreateFolder(drive, ROOT_FOLDER_NAME, null, ROOT)
  const yearId = await findOrCreateFolder(drive, year, rootId, yearFolder(year))
  return (await drive.createFolder(monthFolderName, yearId, monthFolder(month))).id
}

/** Lỡ có hai file cùng ngày (viết từ hai máy cùng lúc) thì dùng file tạo trước. */
async function findEntry(drive: Drive, date: string, known?: KnownFiles): Promise<DriveFile | undefined> {
  const [file] = await drive.search(entryFile(date))
  if (file) return file
  // Không thấy: hỏi thẳng file đã biết trước khi kết luận là chưa có, để không tạo file thứ hai.
  const id = known?.get(date)
  return id ? ((await drive.getFile(id)) ?? undefined) : undefined
}

function toEntry(file: DriveFile, doc: DocContent, date: string): DayEntry {
  return { exists: true, link: file.webViewLink ?? null, blocks: toBlocks(doc.paragraphs, date) }
}

export async function readDay({ drive, docs }: Google, date: string, known?: KnownFiles): Promise<DayEntry> {
  const file = await findEntry(drive, date, known)
  if (!file) return { exists: false, link: null, blocks: [] }
  return toEntry(file, await docs.read(file.id), date)
}

function parseHours(value: string | undefined): number[] {
  if (!value) return []
  return value.split(',').map(Number).filter((hour) => Number.isInteger(hour) && hour >= 0 && hour < 24)
}

/** Số chữ và giờ viết ghi kèm file, để thống kê sau này không phải đọc lại từng file. */
async function recordStats(drive: Drive, file: DriveFile, added: string, now: Date): Promise<void> {
  const words = (Number(file.appProperties?.calloneWords) || 0) + countWords(added)
  const hours = [...parseHours(file.appProperties?.calloneHours), hourOf(now)].slice(-MAX_HOURS)
  try {
    await drive.updateProperties(file.id, { calloneWords: String(words), calloneHours: hours.join(',') })
  } catch {
    // Bài đã lưu xong, thiếu số đếm không đáng để báo lỗi.
  }
}

/**
 * Nối chữ đang viết vào file của ngày, tạo thư mục và file nếu chưa có.
 * `onSending` được gọi ngay trước khi gửi, để nhớ đoạn đó lại: mất mạng thì không biết Google đã nhận hay chưa,
 * lần sau tìm đoạn này trong file để không ghi hai lần.
 */
export async function saveEntry(
  { drive, docs }: Google,
  { date, text, attempt, now }: SaveInput,
  onSending: (block: PendingBlock) => void,
  known?: KnownFiles,
): Promise<SaveResult> {
  const content = sanitizeText(text)
  let file = await findEntry(drive, date, known)
  if (!file) {
    const folderId = await findOrCreateMonthFolder(drive, date)
    const { month, documentName } = entryLocation(date)
    file = await drive.createDocument(documentName, folderId, { ...entryFile(date), calloneMonth: month })
  }
  // Nhớ ngay, trước khi gửi chữ: lần gửi hỏng thì lần sau vẫn dùng đúng file này.
  known?.set(date, file.id)
  const doc = await docs.read(file.id)
  const entry = toEntry(file, doc, date)

  let added = content
  let time = timeLabel(date, now)
  if (attempt && containsBlock(doc.paragraphs, attempt)) {
    if (content === attempt.text) return { status: 'already-saved', entry }
    // Chỉ tự nối khi phần cũ còn nguyên và phần mới bắt đầu sau một khoảng trắng.
    const rest = content.startsWith(attempt.text) ? content.slice(attempt.text.length) : ''
    if (!/^\s/.test(rest)) return { status: 'needs-trim', entry }
    added = sanitizeText(rest.trimStart())
  } else if (attempt && content === attempt.text) {
    time = attempt.time
  }

  onSending({ time, text: added })
  const requests = appendRequests({ title: dateTitle(date), time, text: added, endIndex: doc.endIndex })
  await docs.append(file.id, requests, doc.revisionId)
  await recordStats(drive, file, added, now)
  return { status: 'saved', entry: { ...entry, blocks: [...entry.blocks, { time, text: added }] } }
}

/** Mọi ngày đã có nhật ký, cũ nhất trước. */
export async function listEntries({ drive }: Google): Promise<EntrySummary[]> {
  const files = await drive.search({ calloneKind: 'journal-entry' })
  const byDate = new Map<string, EntrySummary>()
  for (const { appProperties } of files) {
    const date = appProperties?.calloneDate
    if (!date || !isIsoDate(date) || byDate.has(date)) continue
    byDate.set(date, {
      date,
      words: Number(appProperties.calloneWords) || 0,
      hours: parseHours(appProperties.calloneHours),
    })
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date))
}
