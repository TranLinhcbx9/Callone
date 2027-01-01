/**
 * Luật chủ máy (xem spec tài khoản), viết thành hàm thuần để test: máy đổi tài khoản thì xóa dữ liệu chủ cũ trước,
 * và chỉ đổi chủ khi đã xóa xong, để người sau không thấy (hay đẩy lên tài khoản mình) dữ liệu người trước.
 */
import type { Account, AuthState } from '@/shared/lib/auth'
import type { AccountHooks } from '@/shared/types/module'

interface OwnerDeps {
  loadHooks(): Promise<AccountHooks[]>
  /** Cho các store trong tab này đọc lại localStorage. */
  broadcast(): void
  getOwnerId(): string | null
  setOwnerId(id: string): void
  signOut(): Promise<void>
  /** Tài khoản của phiên ngay lúc này, null khi không có phiên. */
  currentAccount(): Account | null
}

export interface SignInDeps extends OwnerDeps {
  /** Đổi tài khoản sẽ mất phần chưa lưu: hỏi người dùng, false là giữ nguyên. */
  confirmSwitch(warnings: string[]): Promise<boolean>
}

export interface SignOutDeps extends OwnerDeps {
  clearOwnerId(): void
}

/** Module nào cũng được chạy hết, rồi mới báo lỗi đầu tiên. */
async function runAll(tasks: (() => void | Promise<void> | undefined)[]): Promise<void> {
  const results = await Promise.allSettled(tasks.map(async (task) => task()))
  const failed = results.find((result) => result.status === 'rejected')
  if (failed) throw failed.reason
}

const wipe = (hooks: AccountHooks[]) => runAll(hooks.map((hook) => () => hook.onSignOut?.()))

const isOther = (owner: string | null, account: Account) => owner !== null && owner !== account.id

/** Đồng bộ hỏng là việc của từng module (tự thử lại), không làm hỏng việc đăng nhập. */
const resume = (hooks: AccountHooks[], account: Account) =>
  runAll(hooks.map((hook) => () => hook.onSignedIn?.(account))).catch(() => {})

export async function runSignedIn(account: Account, deps: SignInDeps): Promise<void> {
  const hooks = await deps.loadHooks()
  if (isOther(deps.getOwnerId(), account)) {
    const warnings = collectWarnings(hooks)
    if (warnings.length > 0) {
      const agreed = await deps.confirmSwitch(warnings)
      // Lúc đang hỏi, tab khác có thể đã đăng xuất hay đổi tài khoản.
      if (deps.currentAccount()?.id !== account.id) return
      if (!agreed) return deps.signOut()
    }
    // Đọc lại: tab khác có thể đã dọn và đổi chủ, dọn nữa là xóa nhầm dữ liệu chủ mới.
    if (isOther(deps.getOwnerId(), account)) await wipe(hooks)
  }
  deps.setOwnerId(account.id)
  deps.broadcast()
  await resume(hooks, account)
}

/**
 * Dọn trước, bỏ phiên sau: module còn cần phiên để đẩy nốt. Bỏ phiên không được (máy chủ lỗi, mạng chập chờn) thì
 * coi như vẫn đăng nhập: trả lại chủ máy và đồng bộ lại để kéo về phần vừa xóa, rồi mới báo lỗi.
 */
export async function runSignOut(deps: SignOutDeps): Promise<void> {
  const hooks = await deps.loadHooks()
  const previous = deps.getOwnerId()
  await wipe(hooks)
  deps.clearOwnerId()
  try {
    await deps.signOut()
  } catch (error) {
    const account = deps.currentAccount()
    const owner = account?.id ?? previous
    if (owner !== null) deps.setOwnerId(owner)
    deps.broadcast()
    // Không chờ: mạng đang lỗi, lời báo đăng xuất không nên treo theo.
    if (account) void resume(hooks, account)
    throw error
  }
  deps.broadcast()
}

export function collectWarnings(hooks: AccountHooks[]): string[] {
  return hooks.flatMap((hook) => hook.unsavedWarning?.() ?? [])
}

export type Gate = 'open' | 'loading' | 'locked'

/** Màn khóa của module private. Máy còn chủ (offline, phiên hết hạn) thì không khóa. */
export function gateFor(auth: AuthState, ownerId: string | null): Gate {
  if (auth.status === 'signed-in') return ownerId !== null && ownerId !== auth.account.id ? 'loading' : 'open'
  if (ownerId !== null) return 'open'
  return auth.status === 'loading' ? 'loading' : 'locked'
}

export type CallbackResult = { code: string } | { error: 'denied' | 'failed' }

export function readCallback(url: string): CallbackResult {
  const params = new URL(url).searchParams
  const error = params.get('error')
  if (error) return { error: error === 'access_denied' ? 'denied' : 'failed' }
  const code = params.get('code')
  return code ? { code } : { error: 'failed' }
}
