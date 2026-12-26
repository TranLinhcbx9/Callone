import { describe, expect, it } from 'vitest'
import { appendRequests, containsBlock, toBlocks, type DocParagraph, type DocsRequest } from '@/modules/journal/domain/document'

const p = (text: string, style = 'NORMAL_TEXT', extra: Partial<DocParagraph> = {}): DocParagraph => ({
  style,
  text,
  images: 0,
  bullet: false,
  ...extra,
})

type Range = { startIndex: number; endIndex: number }

function paragraphStyles(requests: DocsRequest[]) {
  return requests.flatMap((request) =>
    request.updateParagraphStyle
      ? [
          [
            request.updateParagraphStyle.paragraphStyle.namedStyleType,
            request.updateParagraphStyle.range.startIndex,
            request.updateParagraphStyle.range.endIndex,
          ],
        ]
      : [],
  )
}

function ranges(requests: DocsRequest[], kind: 'updateTextStyle' | 'deleteParagraphBullets') {
  return requests.flatMap((request) => {
    const body = request[kind] as { range: Range } | undefined
    return body ? [[body.range.startIndex, body.range.endIndex]] : []
  })
}

describe('appendRequests', () => {
  it('file trống: chèn dòng ngày, dòng giờ, chữ và đặt đúng kiểu', () => {
    const requests = appendRequests({ title: 'Thứ Bảy', time: '07:45', text: 'Dậy sớm', endIndex: 2 })
    expect(requests[0]).toEqual({ insertText: { location: { index: 1 }, text: 'Thứ Bảy\n07:45\nDậy sớm' } })
    expect(paragraphStyles(requests)).toEqual([
      ['HEADING_1', 1, 9],
      ['HEADING_3', 9, 15],
      ['NORMAL_TEXT', 15, 22],
    ])
    // Không lấn vào dấu xuống dòng cuối cùng của thân file.
    expect(ranges(requests, 'updateTextStyle')).toEqual([[1, 22]])
    expect(ranges(requests, 'deleteParagraphBullets')).toEqual([[1, 22]])
  })

  it('file đã có chữ: xuống dòng rồi mới chèn, không lặp dòng ngày, không đụng đoạn cũ', () => {
    const requests = appendRequests({ title: 'Thứ Bảy', time: '12:10', text: 'Ăn trưa', endIndex: 50 })
    expect(requests[0]).toEqual({ insertText: { location: { index: 49 }, text: '\n12:10\nĂn trưa' } })
    expect(paragraphStyles(requests)).toEqual([
      ['HEADING_3', 50, 56],
      ['NORMAL_TEXT', 56, 63],
    ])
    expect(ranges(requests, 'updateTextStyle')).toEqual([[50, 63]])
    expect(ranges(requests, 'deleteParagraphBullets')).toEqual([[50, 63]])
  })

  it('tính vị trí theo UTF-16 khi có emoji và nhiều dòng', () => {
    const requests = appendRequests({ title: 'T', time: '08:00', text: 'vui 😀\ndòng hai', endIndex: 2 })
    expect(paragraphStyles(requests).at(-1)).toEqual(['NORMAL_TEXT', 9, 24])
  })

  it('bỏ gạch đầu dòng trước khi đặt lại kiểu đoạn, vì Google bù thụt lề khi bỏ gạch', () => {
    const requests = appendRequests({ title: 'T', time: '08:00', text: 'a', endIndex: 50 })
    const bullets = requests.findIndex((request) => request.deleteParagraphBullets)
    const firstStyle = requests.findIndex((request) => request.updateParagraphStyle)
    expect(bullets).toBeGreaterThan(0)
    expect(bullets).toBeLessThan(firstStyle)
  })
})

describe('toBlocks', () => {
  it('bỏ dòng ngày, mỗi dòng giờ mở một đoạn', () => {
    const paragraphs = [
      p('Thứ Bảy, 26 tháng 12, 2026', 'HEADING_1'),
      p('07:45', 'HEADING_3'),
      p('Dậy sớm'),
      p(''),
      p('Đi bộ'),
      p('12:10', 'HEADING_3'),
      p('Ăn trưa'),
      p(''),
    ]
    expect(toBlocks(paragraphs, '2026-12-26')).toEqual([
      { time: '07:45', text: 'Dậy sớm\n\nĐi bộ' },
      { time: '12:10', text: 'Ăn trưa' },
    ])
  })

  it('giữ những gì tự thêm trong Docs: chữ trước dòng giờ, tiêu đề khác, gạch đầu dòng, ảnh', () => {
    const paragraphs = [
      p('Chuyến đi', 'HEADING_1'),
      p('07:45', 'HEADING_3'),
      p('sữa', 'NORMAL_TEXT', { bullet: true }),
      p('', 'NORMAL_TEXT', { images: 1 }),
      p('ảnh đây', 'NORMAL_TEXT', { images: 1 }),
    ]
    expect(toBlocks(paragraphs, '2026-12-26')).toEqual([
      { time: null, text: 'Chuyến đi' },
      { time: '07:45', text: '• sữa\n[ảnh]\nảnh đây [ảnh]' },
    ])
  })

  it('file trống thì không có đoạn nào', () => {
    expect(toBlocks([p('')], '2026-12-26')).toEqual([])
  })
})

describe('containsBlock', () => {
  const doc = [
    p('Thứ Bảy', 'HEADING_1'),
    p('07:45', 'HEADING_3'),
    p('Dậy sớm'),
    p('Đi bộ'),
    p('12:10', 'HEADING_3'),
    p('Ăn trưa'),
  ]

  it('tìm được đoạn nằm giữa file, sau nó đã có chữ viết thêm', () => {
    expect(containsBlock(doc, { time: '07:45', text: 'Dậy sớm\nĐi bộ' })).toBe(true)
  })

  it('không nhầm khi chỉ khớp một phần của dòng, hoặc khác giờ', () => {
    expect(containsBlock(doc, { time: '12:10', text: 'Ăn' })).toBe(false)
    expect(containsBlock(doc, { time: '12:11', text: 'Ăn trưa' })).toBe(false)
  })
})
