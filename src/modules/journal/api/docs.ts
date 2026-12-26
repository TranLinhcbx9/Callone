/** Hai lời gọi Google Docs API v1: đọc một file, và nối thêm vào file đó. */
import { journalError } from '@/modules/journal/api/errors'
import type { GoogleRequest } from '@/modules/journal/api/http'
import type { DocParagraph, DocsRequest } from '@/modules/journal/domain/document'

const DOCS_URL = 'https://docs.googleapis.com/v1/documents'
const READ_FIELDS =
  'revisionId,body(content(endIndex,paragraph(elements(textRun(content),inlineObjectElement),paragraphStyle(namedStyleType),bullet)))'

export interface DocContent {
  revisionId: string | null
  /** endIndex của phần tử cuối trong thân file, chỗ để nối thêm. */
  endIndex: number
  paragraphs: DocParagraph[]
}

export interface Docs {
  read(id: string): Promise<DocContent>
  /** Chỉ ghi khi file còn đúng phiên bản đã đọc, để không chèn vào giữa chữ người khác vừa gõ. */
  append(id: string, requests: DocsRequest[], revisionId: string | null): Promise<void>
}

interface RawParagraph {
  elements?: { textRun?: { content?: string }; inlineObjectElement?: unknown }[]
  paragraphStyle?: { namedStyleType?: string }
  bullet?: unknown
}

interface RawDocument {
  revisionId?: string
  body?: { content?: { endIndex?: number; paragraph?: RawParagraph }[] }
}

function toParagraph({ elements = [], paragraphStyle, bullet }: RawParagraph): DocParagraph {
  return {
    style: paragraphStyle?.namedStyleType ?? 'NORMAL_TEXT',
    text: elements.map((element) => element.textRun?.content ?? '').join('').replace(/\n$/, ''),
    images: elements.filter((element) => element.inlineObjectElement).length,
    bullet: Boolean(bullet),
  }
}

export function parseDocument(json: unknown): DocContent {
  const document = (json ?? {}) as RawDocument
  const content = document.body?.content ?? []
  const endIndex = content.at(-1)?.endIndex
  // Không biết chỗ kết thúc thì không đoán: chèn sai chỗ là hỏng bài cũ.
  if (typeof endIndex !== 'number' || endIndex < 2) throw journalError('JN_DRIVE')
  const paragraphs = content.flatMap(({ paragraph }) => (paragraph ? [toParagraph(paragraph)] : []))
  return { revisionId: document.revisionId ?? null, endIndex, paragraphs }
}

export function createDocs(request: GoogleRequest): Docs {
  const url = (id: string) => `${DOCS_URL}/${encodeURIComponent(id)}`
  return {
    async read(id) {
      return parseDocument(await request(`${url(id)}?${new URLSearchParams({ fields: READ_FIELDS })}`))
    },

    async append(id, requests, revisionId) {
      await request(`${url(id)}:batchUpdate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json; charset=UTF-8' },
        body: JSON.stringify({ requests, ...(revisionId && { writeControl: { requiredRevisionId: revisionId } }) }),
      })
    },
  }
}
