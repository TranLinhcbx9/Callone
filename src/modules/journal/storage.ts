/**
 * Dữ liệu trên máy của module Nhật ký (localStorage, tiền tố callone:journal:):
 * - session: access token của Google (sống khoảng 1 giờ), giờ hết hạn và email tài khoản.
 * - account: email lần kết nối gần nhất, gửi làm login_hint để Google khỏi hỏi chọn lại tài khoản.
 * - auth-request: mã state đang chờ Google trả về, để chỉ nhận phản hồi của chính lần bấm kết nối này.
 * - drafts: theo ngày, chữ đang gõ và các đoạn đã bấm Lưu đang chờ lên Drive. Ghi ngay mỗi lần gõ, nên chuyển sang
 *   trang Google, tải lại trang hay mất mạng đều không mất chữ.
 * - files: id file Drive của từng ngày đã biết, phòng khi tìm kiếm của Drive chưa thấy file vừa tạo.
 *
 * Dữ liệu đọc ra được kiểm tra hình dạng, phần hỏng bị bỏ. Getter trả cùng một tham chiếu khi không đổi và có
 * subscribe, dùng được với useSyncExternalStore.
 */
import type { Draft, PendingBlock, QueuedBlock } from '@/modules/journal/domain/entry'
import { isIsoDate } from '@/shared/lib/date'
import { createModuleStorage, type ModuleStorage } from '@/shared/lib/storage'

export interface Session {
  token: string
  /** Mili giây kể từ epoch. */
  expiresAt: number
  email: string | null
}

export interface AuthRequest {
  state: string
  /** Trang trong module để quay về sau khi đăng nhập. */
  returnTo: string
  /** Ngày cần lưu ngay khi quay về (bấm Lưu lúc chưa kết nối), hoặc null. */
  saveDate: string | null
}

const KEYS = {
  session: 'session',
  account: 'account',
  authRequest: 'auth-request',
  drafts: 'drafts',
  files: 'files',
} as const
const STORAGE_PREFIX = 'callone:journal:'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function readSession(raw: unknown): Session | null {
  if (!isRecord(raw)) return null
  const { token, expiresAt, email } = raw
  if (typeof token !== 'string' || token === '' || typeof expiresAt !== 'number') return null
  return { token, expiresAt, email: typeof email === 'string' ? email : null }
}

function readAuthRequest(raw: unknown): AuthRequest | null {
  if (!isRecord(raw)) return null
  const { state, returnTo, saveDate } = raw
  if (typeof state !== 'string' || state === '' || typeof returnTo !== 'string') return null
  return { state, returnTo, saveDate: typeof saveDate === 'string' && isIsoDate(saveDate) ? saveDate : null }
}

function readBlock(raw: unknown): PendingBlock | null {
  if (!isRecord(raw)) return null
  const { time, text } = raw
  return typeof time === 'string' && typeof text === 'string' ? { time, text } : null
}

function readQueue(raw: unknown): QueuedBlock[] {
  if (!Array.isArray(raw)) return []
  return raw.flatMap((item: unknown) => {
    const block = readBlock(item)
    return block ? [{ ...block, sent: isRecord(item) && item.sent === true }] : []
  })
}

function readDraft(raw: Record<string, unknown>, text: string): Draft {
  // Nháp kiểu cũ nhớ đoạn đã gửi ở 'attempt'. Ô chưa đổi thì đó chính là một đoạn đang chờ.
  const attempt = readBlock(raw.attempt)
  if (attempt && attempt.text === text) return { text: '', queue: [{ ...attempt, sent: true }] }
  return { text, queue: readQueue(raw.queue) }
}

function readDrafts(raw: unknown): Record<string, Draft> {
  const result: Record<string, Draft> = {}
  if (!isRecord(raw)) return result
  for (const [date, draft] of Object.entries(raw)) {
    if (!isIsoDate(date) || !isRecord(draft) || typeof draft.text !== 'string') continue
    result[date] = readDraft(draft, draft.text)
  }
  return result
}

function readFileIds(raw: unknown): Record<string, string> {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(Object.entries(raw).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
}

/** Ngày còn chữ đang viết dở hoặc còn đoạn chờ lên Drive. */
function datesWithText(drafts: Record<string, Draft>): string[] {
  return Object.keys(drafts)
    .filter((date) => drafts[date]?.text.trim() !== '' || drafts[date].queue.length > 0)
    .sort()
}

export interface JournalStoreOptions {
  storage?: ModuleStorage
  now?: () => number
  /** Nơi nghe sự kiện 'storage' từ tab khác. Mặc định là window nếu có. */
  eventTarget?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null
}

export interface JournalStore {
  /** null khi chưa kết nối hoặc token đã hết hạn. */
  getSession(): Session | null
  startSession(token: string, expiresAt: number): void
  setAccountEmail(email: string): void
  getAccountEmail(): string | null
  /** Token hết dùng được, vẫn nhớ tài khoản để kết nối lại nhanh. */
  endSession(): void
  /** Ngắt kết nối: quên cả token lẫn tài khoản. Bản nháp giữ nguyên. */
  forgetAccount(): void
  /** Đăng xuất khỏi Callone: xóa mọi thứ của module trên máy, kể cả bản nháp. */
  clear(): void
  saveAuthRequest(request: AuthRequest): void
  /** Đọc rồi xóa: mỗi lần kết nối chỉ nhận một phản hồi. */
  takeAuthRequest(): AuthRequest | null
  getDraft(date: string): Draft | null
  setDraft(date: string, draft: Draft | null): void
  /** Các ngày đang có bản nháp. */
  getDraftDates(): readonly string[]
  getFileId(date: string): string | null
  setFileId(date: string, id: string): void
  /** Hai cờ dưới chỉ giữ trong bộ nhớ, sống từ lúc Google chuyển về tới khi trang dùng xong. */
  requestSave(date: string): void
  takeSaveRequest(date: string): boolean
  setAuthDenied(denied: boolean): void
  getAuthDenied(): boolean
  subscribe(listener: () => void): () => void
}

interface State {
  session: Session | null
  account: string | null
  drafts: Record<string, Draft>
  draftDates: readonly string[]
}

export function createJournalStore(options: JournalStoreOptions = {}): JournalStore {
  const storage = options.storage ?? createModuleStorage('journal')
  const now = options.now ?? Date.now
  const eventTarget =
    options.eventTarget === undefined ? (typeof window === 'undefined' ? null : window) : options.eventTarget

  let state: State | null = null
  let saveRequest: string | null = null
  let authDenied = false
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  const current = (): State => {
    if (state === null) {
      const drafts = readDrafts(storage.get<unknown>(KEYS.drafts, null))
      const account = storage.get<unknown>(KEYS.account, null)
      state = {
        session: readSession(storage.get<unknown>(KEYS.session, null)),
        account: typeof account === 'string' ? account : null,
        drafts,
        draftDates: datesWithText(drafts),
      }
    }
    return state
  }

  const setSession = (session: Session | null) => {
    state = { ...current(), session }
    if (session) storage.set(KEYS.session, session)
    else storage.remove(KEYS.session)
  }

  const onStorageEvent = (event: Event) => {
    const key = (event as StorageEvent).key
    if (typeof key === 'string' && !key.startsWith(STORAGE_PREFIX)) return
    state = null
    notify()
  }
  // Nghe suốt đời store, không chỉ khi có màn hình đang đăng ký: nếu không thì bản nhớ cũ đi mà không hay.
  eventTarget?.addEventListener('storage', onStorageEvent)

  return {
    getSession() {
      const { session } = current()
      return session && session.expiresAt > now() ? session : null
    },

    startSession(token, expiresAt) {
      // Email để trống tới khi hỏi lại Google: người dùng có thể vừa chọn tài khoản khác.
      setSession({ token, expiresAt, email: null })
      authDenied = false
      notify()
    },

    setAccountEmail(email) {
      const { session } = current()
      if (session) setSession({ ...session, email })
      state = { ...current(), account: email }
      storage.set(KEYS.account, email)
      notify()
    },

    getAccountEmail: () => current().account,

    endSession() {
      setSession(null)
      notify()
    },

    forgetAccount() {
      setSession(null)
      state = { ...current(), account: null }
      storage.remove(KEYS.account)
      notify()
    },

    clear() {
      Object.values(KEYS).forEach((key) => storage.remove(key))
      state = null
      saveRequest = null
      authDenied = false
      notify()
    },

    saveAuthRequest: (request) => storage.set(KEYS.authRequest, request),

    takeAuthRequest() {
      const request = readAuthRequest(storage.get<unknown>(KEYS.authRequest, null))
      storage.remove(KEYS.authRequest)
      return request
    },

    getDraft: (date) => current().drafts[date] ?? null,

    setDraft(date, draft) {
      const snapshot = current()
      // Sửa trên bản đang nằm trong máy: cửa sổ khác có thể vừa ghi nháp của ngày khác.
      const stored = storage.get<unknown>(KEYS.drafts, null)
      const base = stored === null ? snapshot.drafts : readDrafts(stored)
      if (!draft && !base[date] && !snapshot.drafts[date]) return
      const drafts = { ...base }
      if (draft) drafts[date] = draft
      else delete drafts[date]
      const dates = datesWithText(drafts)
      const draftDates = dates.join() === snapshot.draftDates.join() ? snapshot.draftDates : dates
      state = { ...snapshot, drafts, draftDates }
      storage.set(KEYS.drafts, drafts)
      notify()
    },

    getDraftDates: () => current().draftDates,

    getFileId: (date) => readFileIds(storage.get<unknown>(KEYS.files, null))[date] ?? null,

    setFileId(date, id) {
      storage.set(KEYS.files, { ...readFileIds(storage.get<unknown>(KEYS.files, null)), [date]: id })
    },

    requestSave(date) {
      saveRequest = date
    },

    takeSaveRequest(date) {
      if (saveRequest !== date) return false
      saveRequest = null
      return true
    },

    setAuthDenied(denied) {
      authDenied = denied
      notify()
    },

    getAuthDenied: () => authDenied,

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

/** Store dùng chung của module. */
export const journalStore: JournalStore = createJournalStore()
