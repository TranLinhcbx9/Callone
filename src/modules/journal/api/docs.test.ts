import { describe, expect, it } from 'vitest'
import { createDocs, parseDocument } from '@/modules/journal/api/docs'
import type { GoogleRequest } from '@/modules/journal/api/http'

const response = {
  revisionId: 'r1',
  body: {
    content: [
      { endIndex: 1 },
      { endIndex: 7, paragraph: { elements: [{ textRun: { content: '07:45\n' } }], paragraphStyle: { namedStyleType: 'HEADING_3' } } },
      {
        endIndex: 13,
        paragraph: {
          elements: [{ textRun: { content: 'sữa' } }, { inlineObjectElement: {} }, { textRun: { content: '\n' } }],
          bullet: {},
        },
      },
    ],
  },
}

describe('parseDocument', () => {
  it('lấy chỗ kết thúc file, chữ từng đoạn, số ảnh, gạch đầu dòng', () => {
    expect(parseDocument(response)).toEqual({
      revisionId: 'r1',
      endIndex: 13,
      paragraphs: [
        { style: 'HEADING_3', text: '07:45', images: 0, bullet: false },
        { style: 'NORMAL_TEXT', text: 'sữa', images: 1, bullet: true },
      ],
    })
  })

  it('không đọc được chỗ kết thúc file thì báo lỗi, không đoán', () => {
    expect(() => parseDocument({})).toThrow('JN_DRIVE')
  })
})

describe('Docs', () => {
  function fake() {
    const calls: { url: string; init: RequestInit }[] = []
    const request = (async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init })
      return response
    }) as GoogleRequest
    return { docs: createDocs(request), calls }
  }

  it('đọc đúng phần cần', async () => {
    const { docs, calls } = fake()
    await docs.read('abc')
    const url = new URL(calls[0]!.url)
    expect(url.origin + url.pathname).toBe('https://docs.googleapis.com/v1/documents/abc')
    expect(url.searchParams.get('fields')).toContain('revisionId,body(content(endIndex,paragraph(')
  })

  it('nối vào cuối chỉ khi file chưa bị ai sửa từ lúc đọc', async () => {
    const { docs, calls } = fake()
    const requests = [{ insertText: { location: { index: 1 }, text: 'a' } }]
    await docs.append('abc', requests, 'r1')
    await docs.append('abc', requests, null)
    expect(calls[0]!.url).toBe('https://docs.googleapis.com/v1/documents/abc:batchUpdate')
    expect(JSON.parse(calls[0]!.init.body as string)).toEqual({ requests, writeControl: { requiredRevisionId: 'r1' } })
    expect(JSON.parse(calls[1]!.init.body as string)).toEqual({ requests })
  })
})
