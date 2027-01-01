/**
 * Đăng nhập Google qua Supabase Auth (PKCE, kiểu chuyển trang). Google trả về /auth/callback?code=...
 * detectSessionInUrl tắt (xem supabase.ts) vì Nhật ký cũng nhận access_token của Google trên URL.
 * supabase-js được nạp lười: trang chủ không kéo theo nó, và thiếu biến môi trường thì coi như chưa đăng nhập.
 */
export interface Account {
  id: string
  name: string
  avatarUrl: string | null
  email: string | null
}

/** 'signed-out' gồm cả lúc phiên hết hạn. Muốn biết máy thuộc ai thì dùng getOwnerId(). */
export type AuthState =
  | { status: 'loading' }
  | { status: 'signed-out' }
  | { status: 'signed-in'; account: Account }

export const AUTH_CALLBACK_PATH = '/auth/callback'
const RETURN_KEY = 'callone:account:return-to'

const client = async () => (await import('@/shared/lib/supabase')).supabase

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null)

interface SessionUser {
  id: string
  email?: string
  user_metadata?: Record<string, unknown>
}

export function toAccount(user: SessionUser): Account {
  const meta = user.user_metadata ?? {}
  return {
    id: user.id,
    name: text(meta.full_name) ?? text(meta.name) ?? 'Người dùng',
    avatarUrl: text(meta.avatar_url) ?? text(meta.picture),
    email: user.email ?? null,
  }
}

let state: AuthState = { status: 'loading' }
let started = false
const listeners = new Set<() => void>()

function setState(next: AuthState) {
  // Cùng một người thì giữ tham chiếu cũ: token làm mới mỗi giờ không được làm chạy lại đồng bộ.
  if (next.status === state.status && (next.status !== 'signed-in' || (state.status === 'signed-in' && state.account.id === next.account.id))) {
    return
  }
  state = next
  listeners.forEach((listener) => listener())
}

const fromUser = (user: SessionUser | undefined): AuthState =>
  user ? { status: 'signed-in', account: toAccount(user) } : { status: 'signed-out' }

function start() {
  if (started) return
  started = true
  void client()
    .then((supabase) => {
      supabase.auth.onAuthStateChange((_event, session) => setState(fromUser(session?.user)))
    })
    .catch(() => setState({ status: 'signed-out' }))
}

export const authStore = {
  getState(): AuthState {
    return state
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener)
    start()
    return () => void listeners.delete(listener)
  },
}

/** Chỉ nhận đường dẫn trong app, để link đăng nhập không đá người dùng sang trang khác. */
export function safeReturnTo(value: unknown): string {
  return typeof value === 'string' && value.startsWith('/') && !value.startsWith('//') && !value.includes('\\') ? value : '/'
}

export async function signInWithGoogle(returnTo: string): Promise<void> {
  try {
    sessionStorage.setItem(RETURN_KEY, safeReturnTo(returnTo))
  } catch {
    // Không nhớ được thì quay về trang chủ.
  }
  const supabase = await client()
  const { error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: `${window.location.origin}${AUTH_CALLBACK_PATH}`, queryParams: { prompt: 'select_account' } },
  })
  if (error) throw error
}

/** Đổi code lấy phiên. Trả đường dẫn để quay về. */
export async function completeSignIn(code: string): Promise<string> {
  const supabase = await client()
  const { error } = await supabase.auth.exchangeCodeForSession(code)
  if (error) throw error
  try {
    return safeReturnTo(sessionStorage.getItem(RETURN_KEY))
  } catch {
    return '/'
  }
}

/** Chỉ bỏ phiên trên máy này. Dọn dữ liệu theo tài khoản là việc của app (app/account). */
export async function signOut(): Promise<void> {
  const supabase = await client()
  const { error } = await supabase.auth.signOut({ scope: 'local' })
  if (error) throw error
}
