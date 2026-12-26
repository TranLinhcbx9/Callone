/**
 * Đăng nhập Google ngay trên trình duyệt (OAuth 2.0 cho ứng dụng web phía client, kiểu chuyển trang): app chuyển
 * sang trang Google, Google chuyển về /journal kèm access token trong phần #... của địa chỉ. Không có server, không
 * có client secret, không nạp script của Google, token chỉ sống khoảng 1 giờ.
 */
import type { AuthRequest } from '@/modules/journal/storage'

/** Chỉ đụng được file do app này tạo. Google xếp vào nhóm quyền không nhạy cảm. */
export const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.file'
const AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth'

/** Coi token hết hạn sớm một chút để không đứt giữa chừng một lần lưu. */
const EXPIRY_MARGIN_MS = 60_000

export interface AuthUrlInput {
  clientId: string
  redirectUri: string
  state: string
  /** Email đã kết nối lần trước. Có thì Google chuyển về luôn, không hỏi chọn tài khoản. */
  loginHint: string | null
}

export function buildAuthUrl({ clientId, redirectUri, state, loginHint }: AuthUrlInput): string {
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: 'token',
    scope: DRIVE_SCOPE,
    include_granted_scopes: 'true',
    state,
  })
  if (loginHint) params.set('login_hint', loginHint)
  else params.set('prompt', 'select_account')
  return `${AUTH_URL}?${params}`
}

const fragment = (hash: string) => new URLSearchParams(hash.replace(/^#/, ''))

export function hasAuthResponse(hash: string): boolean {
  const params = fragment(hash)
  return params.has('access_token') || params.has('error')
}

export type AuthResponse =
  /** Không phải trả lời cho lần kết nối do app này bắt đầu (link giả, trang cũ): bỏ qua. */
  | { kind: 'ignored' }
  | { kind: 'denied'; request: AuthRequest }
  | { kind: 'connected'; token: string; expiresAt: number; request: AuthRequest }

export function readAuthResponse(hash: string, request: AuthRequest | null, now: number): AuthResponse {
  if (!request) return { kind: 'ignored' }
  const params = fragment(hash)
  const state = params.get('state')
  if (params.has('error') && (state === null || state === request.state)) return { kind: 'denied', request }
  // Token phải đi kèm đúng state: không thì ai đó có thể gửi link nhét token của họ, để nhật ký lưu vào Drive của họ.
  const token = params.get('access_token')
  if (!token || state !== request.state) return { kind: 'ignored' }
  const scope = params.get('scope')
  if (scope !== null && !scope.split(' ').includes(DRIVE_SCOPE)) return { kind: 'denied', request }
  const seconds = Number(params.get('expires_in')) || 3600
  return { kind: 'connected', token, expiresAt: now + seconds * 1000 - EXPIRY_MARGIN_MS, request }
}
