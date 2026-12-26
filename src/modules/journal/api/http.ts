/** Gọi Google API bằng access token của người dùng, trả JSON. Dùng chung cho Drive và Docs. */
import { driveError, journalError } from '@/modules/journal/api/errors'
import { toAppError } from '@/shared/lib/errors'

export type FetchLike = (url: string, init: RequestInit) => Promise<Response>
export type GoogleRequest = <T>(url: string, init?: RequestInit) => Promise<T>

export interface GoogleRequestOptions {
  getToken: () => string | null
  /** Google trả 401: token không còn dùng được. */
  onUnauthorized: () => void
  fetch?: FetchLike
  timeoutMs?: number
}

const TIMEOUT_MS = 30_000

export function createGoogleRequest(options: GoogleRequestOptions): GoogleRequest {
  const send: FetchLike = options.fetch ?? ((url, init) => globalThis.fetch(url, init))

  return async <T>(url: string, init: RequestInit = {}): Promise<T> => {
    const token = options.getToken()
    if (!token) throw journalError('JN_NOT_CONNECTED')
    const headers = new Headers(init.headers)
    headers.set('Authorization', `Bearer ${token}`)
    let response: Response
    let body: unknown
    // Mạng di động chập chờn có thể treo request rất lâu; quá hạn thì coi như mất mạng để người viết thử lại.
    const signal =
      typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(options.timeoutMs ?? TIMEOUT_MS) : undefined
    try {
      // no-store: nội dung đọc để quyết định ghi phải là bản mới nhất.
      response = await send(url, { ...init, headers, cache: 'no-store', signal })
      body = await response.json().catch((error: unknown) => {
        if (response.ok) throw error
        return null
      })
    } catch (error) {
      // Kể cả khi đứt giữa chừng lúc đang đọc phản hồi: không biết Google đã làm xong chưa.
      throw toAppError(error, 0)
    }
    if (response.ok) return body as T
    if (response.status === 401) options.onUnauthorized()
    throw driveError(response.status, body)
  }
}
