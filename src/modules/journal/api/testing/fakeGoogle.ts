/**
 * Drive và Docs giả trong bộ nhớ cho test (unit và e2e). Docs giả đếm vị trí như Docs thật: theo UTF-16, mỗi đoạn
 * kết thúc bằng một dấu xuống dòng, ảnh chiếm một vị trí, thân file bắt đầu từ 1.
 */
import type { DocContent, Docs } from '@/modules/journal/api/docs'
import type { AppProperties, Drive, DriveFile } from '@/modules/journal/api/drive'
import { journalError } from '@/modules/journal/api/errors'
import type { DocParagraph, DocsRange, DocsRequest } from '@/modules/journal/domain/document'

export interface FakeFile {
  id: string
  name: string
  mimeType: 'folder' | 'document'
  parent: string | null
  appProperties: AppProperties
  trashed: boolean
}

const EMPTY: DocParagraph = { style: 'NORMAL_TEXT', text: '', images: 0, bullet: false }
const size = (paragraph: DocParagraph) => paragraph.text.length + paragraph.images + 1

/** Vị trí [bắt đầu, kết thúc) của từng đoạn trong thân file. */
function spans(paragraphs: DocParagraph[]): DocsRange[] {
  let startIndex = 1
  return paragraphs.map((paragraph) => {
    const span = { startIndex, endIndex: startIndex + size(paragraph) }
    startIndex = span.endIndex
    return span
  })
}

function insertText(paragraphs: DocParagraph[], index: number, text: string): DocParagraph[] {
  const all = spans(paragraphs)
  const at = all.findIndex((span) => index >= span.startIndex && index < span.endIndex)
  const target = paragraphs[at]
  if (!target) throw journalError('JN_DRIVE', 400)
  const offset = index - all[at]!.startIndex
  const lines = `${target.text.slice(0, offset)}${text}${target.text.slice(offset)}`.split('\n')
  const split = lines.map((line, position) => ({ ...target, text: line, images: position === 0 ? target.images : 0 }))
  return [...paragraphs.slice(0, at), ...split, ...paragraphs.slice(at + 1)]
}

function apply(paragraphs: DocParagraph[], request: DocsRequest): DocParagraph[] {
  if (request.insertText) return insertText(paragraphs, request.insertText.location.index, request.insertText.text)
  const change = request.updateParagraphStyle ?? request.deleteParagraphBullets
  if (!change) return paragraphs
  const all = spans(paragraphs)
  return paragraphs.map((paragraph, index) => {
    const span = all[index]!
    if (span.startIndex >= change.range.endIndex || span.endIndex <= change.range.startIndex) return paragraph
    return request.updateParagraphStyle
      ? { ...paragraph, style: request.updateParagraphStyle.paragraphStyle.namedStyleType }
      : { ...paragraph, bullet: false }
  })
}

export function createFakeGoogle() {
  const files: FakeFile[] = []
  const documents = new Map<string, DocParagraph[]>()
  const revisions = new Map<string, number>()
  let nextId = 1

  const toDriveFile = (file: FakeFile): DriveFile => ({
    id: file.id,
    name: file.name,
    appProperties: { ...file.appProperties },
    ...(file.mimeType === 'document' && { webViewLink: `https://docs.google.com/document/d/${file.id}/edit` }),
  })

  const create = (name: string, mimeType: FakeFile['mimeType'], parent: string | null, appProperties: AppProperties) => {
    const file: FakeFile = { id: `id${nextId++}`, name, mimeType, parent, appProperties: { ...appProperties }, trashed: false }
    files.push(file)
    if (mimeType === 'document') documents.set(file.id, [{ ...EMPTY }])
    return toDriveFile(file)
  }

  const drive: Drive = {
    getAccountEmail: async () => 'ban@gmail.com',
    search: async (properties) =>
      files
        .filter((file) => !file.trashed && Object.entries(properties).every(([key, value]) => file.appProperties[key] === value))
        .map(toDriveFile),
    getFile: async (id) => {
      const file = files.find((item) => item.id === id && !item.trashed)
      return file ? toDriveFile(file) : null
    },
    createFolder: async (name, parentId, properties) => create(name, 'folder', parentId, properties),
    createDocument: async (name, parentId, properties) => create(name, 'document', parentId, properties),
    updateProperties: async (id, properties) => {
      const file = files.find((item) => item.id === id)
      if (file) Object.assign(file.appProperties, properties)
    },
  }

  const docs: Docs = {
    async read(id): Promise<DocContent> {
      const paragraphs = documents.get(id)
      if (!paragraphs) throw journalError('JN_DRIVE', 404)
      return {
        revisionId: `r${revisions.get(id) ?? 0}`,
        endIndex: spans(paragraphs).at(-1)!.endIndex,
        paragraphs: paragraphs.map((paragraph) => ({ ...paragraph })),
      }
    },
    async append(id, requests, revisionId) {
      const paragraphs = documents.get(id)
      if (!paragraphs) throw journalError('JN_DRIVE', 404)
      if (revisionId !== null && revisionId !== `r${revisions.get(id) ?? 0}`) throw journalError('JN_DRIVE', 400)
      documents.set(id, requests.reduce(apply, paragraphs))
      revisions.set(id, (revisions.get(id) ?? 0) + 1)
    },
  }

  /** 'Nhật ký/2026/Tháng 12/27-12-2026' */
  const path = (file: FakeFile): string => {
    const parent = files.find((item) => item.id === file.parent)
    return parent ? `${path(parent)}/${file.name}` : file.name
  }

  return { files, documents, drive, docs, path }
}
