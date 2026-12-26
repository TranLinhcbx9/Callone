/**
 * Vài lời gọi Google Drive API v3: tìm, tạo thư mục và file Docs trống, ghi nhãn. Nội dung file đọc và ghi qua
 * Docs API (docs.ts). Với quyền drive.file, app chỉ thấy file do chính nó tạo ra.
 */
import type { GoogleRequest } from '@/modules/journal/api/http'
import { isAppError } from '@/shared/lib/errors'

const FILES_URL = 'https://www.googleapis.com/drive/v3/files'
const ABOUT_URL = 'https://www.googleapis.com/drive/v3/about'
const DOCUMENT_TYPE = 'application/vnd.google-apps.document'
const FOLDER_TYPE = 'application/vnd.google-apps.folder'
const FILE_FIELDS = 'id,name,webViewLink,appProperties'

/** Nhãn ẩn gắn lên file, chỉ app tạo ra nó mới đọc được. */
export type AppProperties = Record<string, string>

export interface DriveFile {
  id: string
  name: string
  webViewLink?: string
  appProperties?: AppProperties
}

export interface Drive {
  getAccountEmail(): Promise<string | null>
  /** File chưa vào thùng rác có đủ các nhãn, cũ nhất trước. */
  search(properties: AppProperties): Promise<DriveFile[]>
  /** File theo id, null nếu không còn: đã xóa, ở thùng rác, hoặc thuộc tài khoản khác. */
  getFile(id: string): Promise<DriveFile | null>
  createFolder(name: string, parentId: string | null, properties: AppProperties): Promise<DriveFile>
  createDocument(name: string, parentId: string, properties: AppProperties): Promise<DriveFile>
  /** Chỉ ghi các nhãn được truyền, nhãn khác giữ nguyên. */
  updateProperties(id: string, properties: AppProperties): Promise<void>
}

function quote(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
}

export function searchQuery(properties: AppProperties): string {
  const clauses = Object.entries(properties).map(
    ([key, value]) => `appProperties has { key='${quote(key)}' and value='${quote(value)}' }`,
  )
  return [...clauses, 'trashed = false'].join(' and ')
}

export function createDrive(request: GoogleRequest): Drive {
  const sendJson = <T>(url: string, method: string, body: unknown) =>
    request<T>(url, { method, headers: { 'Content-Type': 'application/json; charset=UTF-8' }, body: JSON.stringify(body) })
  const create = (metadata: Record<string, unknown>) =>
    sendJson<DriveFile>(`${FILES_URL}?fields=${FILE_FIELDS}`, 'POST', metadata)

  return {
    async getAccountEmail() {
      const about = await request<{ user?: { emailAddress?: string } }>(`${ABOUT_URL}?fields=user(emailAddress)`)
      return about.user?.emailAddress ?? null
    },

    async search(properties) {
      const files: DriveFile[] = []
      let pageToken: string | undefined
      do {
        const params = new URLSearchParams({
          q: searchQuery(properties),
          fields: `nextPageToken,files(${FILE_FIELDS})`,
          orderBy: 'createdTime',
          pageSize: '1000',
          spaces: 'drive',
        })
        if (pageToken) params.set('pageToken', pageToken)
        const page = await request<{ files?: DriveFile[]; nextPageToken?: string }>(`${FILES_URL}?${params}`)
        files.push(...(page.files ?? []))
        pageToken = page.nextPageToken
      } while (pageToken)
      return files
    },

    async getFile(id) {
      try {
        const url = `${FILES_URL}/${encodeURIComponent(id)}?fields=${FILE_FIELDS},trashed`
        const { trashed, ...file } = await request<DriveFile & { trashed?: boolean }>(url)
        return trashed ? null : file
      } catch (error) {
        if (isAppError(error) && error.status === 404) return null
        throw error
      }
    },

    createFolder: (name, parentId, properties) =>
      create({ name, mimeType: FOLDER_TYPE, appProperties: properties, ...(parentId && { parents: [parentId] }) }),

    createDocument: (name, parentId, properties) =>
      create({ name, mimeType: DOCUMENT_TYPE, parents: [parentId], appProperties: properties }),

    async updateProperties(id, properties) {
      await sendJson(`${FILES_URL}/${encodeURIComponent(id)}?fields=id`, 'PATCH', { appProperties: properties })
    },
  }
}
