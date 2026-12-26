/**
 * Nội dung một file Docs nhật ký: dựng các đoạn để hiện trong app, tìm đoạn đã gửi (để không ghi trùng), và dựng
 * lệnh Docs API nối đoạn mới vào cuối file đúng định dạng.
 */
import { dateTitle, type PendingBlock } from '@/modules/journal/domain/entry'

export interface DocParagraph {
  /** namedStyleType của Docs: NORMAL_TEXT, HEADING_1... */
  style: string
  /** Không kèm dấu xuống dòng cuối đoạn. */
  text: string
  images: number
  bullet: boolean
}

export interface Block {
  /** null: chữ không nằm dưới dòng giờ nào (người viết tự thêm trong Docs). */
  time: string | null
  text: string
}

export interface DocsRange {
  startIndex: number
  endIndex: number
}

/** Phần lệnh documents.batchUpdate mà Nhật ký dùng. Mỗi lệnh chỉ có đúng một trường. */
export interface DocsRequest {
  insertText?: { location: { index: number }; text: string }
  updateParagraphStyle?: { range: DocsRange; paragraphStyle: { namedStyleType: string }; fields: string }
  updateTextStyle?: { range: DocsRange; textStyle: Record<string, never>; fields: string }
  deleteParagraphBullets?: { range: DocsRange }
}

function displayLine({ text, images, bullet }: DocParagraph): string {
  const body = [text, images > 0 ? '[ảnh]' : ''].filter(Boolean).join(' ')
  return bullet && body ? `• ${body}` : body
}

function trimBlankLines(lines: string[]): string[] {
  let start = 0
  let end = lines.length
  while (start < end && lines[start]?.trim() === '') start++
  while (end > start && lines[end - 1]?.trim() === '') end--
  return lines.slice(start, end)
}

/** Mỗi dòng giờ (Tiêu đề 3) mở một đoạn. Dòng ngày ở đầu file bỏ đi vì màn hình đã có. */
export function toBlocks(paragraphs: readonly DocParagraph[], date: string): Block[] {
  const title = dateTitle(date)
  const blocks: { time: string | null; lines: string[] }[] = []
  let titleSkipped = false
  for (const paragraph of paragraphs) {
    if (!titleSkipped && paragraph.style === 'HEADING_1' && paragraph.text.trim() === title) {
      titleSkipped = true
      continue
    }
    if (paragraph.style === 'HEADING_3' && paragraph.text.trim() !== '') {
      blocks.push({ time: paragraph.text.trim(), lines: [] })
      continue
    }
    let current = blocks.at(-1)
    if (!current) {
      current = { time: null, lines: [] }
      blocks.push(current)
    }
    current.lines.push(displayLine(paragraph))
  }
  return blocks
    .map(({ time, lines }) => ({ time, text: trimBlankLines(lines).join('\n') }))
    .filter((block) => block.time !== null || block.text !== '')
}

/** Đoạn này (đúng dòng giờ và trọn từng dòng chữ) đã nằm đâu đó trong file chưa. */
export function containsBlock(paragraphs: readonly DocParagraph[], { time, text }: PendingBlock): boolean {
  return `\n${paragraphs.map((paragraph) => paragraph.text).join('\n')}\n`.includes(`\n${time}\n${text}\n`)
}

const PARAGRAPH_FIELDS = 'namedStyleType,alignment,indentStart,indentFirstLine'
const TEXT_FIELDS =
  'bold,italic,underline,strikethrough,smallCaps,backgroundColor,foregroundColor,fontSize,weightedFontFamily,baselineOffset,link'

export interface AppendInput {
  /** Dòng ngày, chỉ được chèn khi file còn trống. */
  title: string
  time: string
  /** Đã qua sanitizeText. */
  text: string
  /** endIndex của phần tử cuối trong thân file. */
  endIndex: number
}

/**
 * Lệnh nối một đoạn vào cuối file. Docs đếm vị trí theo UTF-16, đúng như `length` của chuỗi JavaScript.
 * Đoạn mới được đặt lại kiểu đoạn, kiểu chữ và bỏ gạch đầu dòng, để không lây định dạng của dòng cuối cũ.
 */
export function appendRequests({ title, time, text, endIndex }: AppendInput): DocsRequest[] {
  // File trống chỉ có một dấu xuống dòng (endIndex 2). Chèn ngay trước dấu xuống dòng cuối cùng của thân file.
  const empty = endIndex <= 2
  const index = endIndex - 1
  const head = empty ? `${title}\n` : '\n'
  const timeStart = index + head.length
  const textStart = timeStart + time.length + 1
  // Không lấn vào dấu xuống dòng cuối cùng của thân file: định dạng đoạn vẫn áp cho dòng cuối.
  const end = textStart + text.length
  const added = { startIndex: empty ? index : index + 1, endIndex: end }

  const style = (namedStyleType: string, startIndex: number, endIndex: number): DocsRequest => ({
    updateParagraphStyle: { range: { startIndex, endIndex }, paragraphStyle: { namedStyleType }, fields: PARAGRAPH_FIELDS },
  })

  return [
    { insertText: { location: { index }, text: `${head}${time}\n${text}` } },
    // Bỏ gạch đầu dòng trước: Google bù thêm thụt lề khi bỏ gạch, nên bước đặt lại kiểu đoạn phải chạy sau.
    { deleteParagraphBullets: { range: added } },
    ...(empty ? [style('HEADING_1', index, timeStart)] : []),
    style('HEADING_3', timeStart, textStart),
    style('NORMAL_TEXT', textStart, end),
    { updateTextStyle: { range: added, textStyle: {}, fields: TEXT_FIELDS } },
  ]
}
