/**
 * Dữ liệu lưu trên máy của module Quán ăn (localStorage, tiền tố callone:places:):
 * - Danh sách đã lưu: [{ listId, role, token, title, lastOpenedAt, editLinkSaved, viewToken? }]. Mỗi danh sách một mục:
 *   có cả link sửa và link xem thì giữ link sửa, link xem cất kèm ở viewToken phòng khi link sửa đã bị đổi ở máy khác.
 *   Trang của chủ (/places/m/<id>) không có token trên URL nên đây là chỗ giữ khóa: danh sách của mình không bao giờ bị
 *   từ chối lưu, chỉ link xem nhận từ người khác mới có trần MAX_VIEW_LISTS.
 *   Danh sách mở bằng tài khoản (không giữ link sửa) có token bằng chính listId.
 * - owned: id các danh sách đã biết là của tài khoản đang đăng nhập, để đăng xuất thì bỏ chúng khỏi máy.
 * - Thành phố lần trước, và bản nháp đang gõ theo danh sách + id quán (hoặc 'new').
 * - Thao tác đang chờ server xác nhận: tạo danh sách, đổi link sửa, đổi link xem. Token mới và p_op_id được ghi xuống
 *   đây TRƯỚC khi gọi server (hợp đồng mục 10), để mất phản hồi giữa chừng không làm mất link hay đổi link hai lần.
 *
 * Dữ liệu đọc ra được kiểm hình dạng, phần hỏng bị bỏ. Trạng thái giữ cả trong bộ nhớ nên khi trình duyệt chặn ghi
 * app vẫn chạy trong phiên đó. Getter trả cùng tham chiếu khi không đổi, dùng được với useSyncExternalStore.
 */
import { PL_LIMITS, TOKEN_PATTERN } from '@/modules/places/api/contract'
import { MEAL_TIMES, PLACE_LIMITS, PRICE_BANDS, type PlaceDraft } from '@/modules/places/domain/form'
import type { Role } from '@/modules/places/domain/types'
import { createModuleStorage, type ModuleStorage } from '@/shared/lib/storage'

export const MAX_VIEW_LISTS = 200

/** Khóa bản nháp của quán chưa có trên server. Quán đã có thì khóa là id của nó. */
export const NEW_PLACE_KEY = 'new'

export interface SavedList {
  listId: string
  role: Role
  token: string
  title: string
  /** Mili giây kể từ epoch. */
  lastOpenedAt: number
  /** Chỉ có nghĩa với role 'edit': chủ đã chép hoặc gửi link sửa đang dùng. Chưa thì trang còn nhắc. */
  editLinkSaved: boolean
  /** Chỉ có ở mục role 'edit': link xem của chính danh sách này mà máy đã mở. */
  viewToken?: string
}

export type RememberInput = Pick<SavedList, 'listId' | 'role' | 'token' | 'title'>

/** 'full': đã đủ MAX_VIEW_LISTS link xem khác. 'invalid': token sai định dạng hoặc thiếu id. */
export type RememberResult = 'saved' | 'full' | 'invalid'

/** Mục mở bằng tài khoản: không giữ link sửa, id danh sách đứng ở chỗ token. */
export function isAccountEntry(list: Pick<SavedList, 'listId' | 'role' | 'token'>): boolean {
  return list.role === 'edit' && list.token === list.listId
}

export interface PlaceDraftEntry {
  draft: PlaceDraft
  /** Id của quán. Với quán mới, id được chọn từ lúc mở form và giữ nguyên qua mọi lần gửi lại. */
  placeId: string
  /** Phiên bản lúc form bắt đầu sửa, null với quán mới. */
  baseVersion: number | null
}

export interface PendingCreate {
  token: string
  title: string
}

export interface PendingEditRotation {
  listId: string
  oldToken: string
  newToken: string
}

export interface PendingViewRotation {
  listId: string
  opId: string
  expectedVersion: number
}

const KEYS = {
  lists: 'lists',
  lastCity: 'last-city',
  drafts: 'drafts',
  create: 'pending-create',
  editRotations: 'pending-edit-rotations',
  viewRotations: 'pending-view-rotations',
  owned: 'owned',
  wiped: 'wiped',
} as const
const STORAGE_PREFIX = 'callone:places:'
const MAX_ID_LENGTH = 64

type Dict = Record<string, unknown>

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isId(value: unknown): value is string {
  return typeof value === 'string' && value !== '' && value.length <= MAX_ID_LENGTH
}

function isToken(value: unknown): value is string {
  return typeof value === 'string' && TOKEN_PATTERN.test(value)
}

function isVersion(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1
}

/** Mỗi danh sách một mục: trùng id thì giữ link sửa trước link xem, cùng quyền thì giữ mục mở gần hơn. */
export function readSavedLists(raw: unknown): SavedList[] {
  if (!Array.isArray(raw)) return []
  const byId = new Map<string, SavedList>()
  for (const item of raw) {
    if (!isDict(item)) continue
    const { listId, role, token, title, lastOpenedAt, editLinkSaved, viewToken } = item
    if (!isId(listId) || (role !== 'edit' && role !== 'view')) continue
    // Token bằng listId chỉ hợp lệ ở mục sửa (danh sách mở bằng tài khoản).
    const byAccount = role === 'edit' && token === listId
    if (!isToken(token) && !byAccount) continue
    if (typeof title !== 'string' || typeof lastOpenedAt !== 'number' || !Number.isFinite(lastOpenedAt)) continue
    const entry: SavedList = {
      listId,
      role,
      token: byAccount ? listId : (token as string),
      title: title.slice(0, PL_LIMITS.listTitle),
      lastOpenedAt,
      // Không có link sửa nào để mà cất.
      editLinkSaved: byAccount || editLinkSaved === true,
      ...(role === 'edit' && isToken(viewToken) ? { viewToken } : {}),
    }
    const other = byId.get(listId)
    const better =
      !other || (entry.role !== other.role ? entry.role === 'edit' : entry.lastOpenedAt > other.lastOpenedAt)
    if (better) byId.set(listId, entry)
  }
  return [...byId.values()].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
}

function isText(value: unknown): value is string {
  return typeof value === 'string'
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

/** Bản nháp đúng hình dạng PlaceDraft, hoặc null. Chữ đang gõ dở (kể cả quá dài) vẫn giữ: form tự báo lỗi. */
function readDraft(raw: unknown): PlaceDraft | null {
  if (!isDict(raw)) return null
  const { name, city, status, rating, dish, priceBand, mealTimes, tags, address, mapsText } = raw
  const { lat, lng, visitedMonth, note, hidden } = raw
  if (!isText(name) || !isText(city) || !isText(dish) || !isText(address) || !isText(mapsText)) return null
  if (!isText(visitedMonth) || !isText(note) || typeof hidden !== 'boolean') return null
  if (status !== 'eaten' && status !== 'want') return null
  if (!isNullableNumber(rating) || !isNullableNumber(lat) || !isNullableNumber(lng)) return null
  const band = priceBand === null ? null : PRICE_BANDS.find((item) => item.value === priceBand)?.value
  if (band === undefined || !Array.isArray(mealTimes) || !Array.isArray(tags) || !tags.every(isText)) return null
  return {
    name,
    city,
    status,
    rating,
    dish,
    priceBand: band,
    mealTimes: MEAL_TIMES.map((meal) => meal.value).filter((value) => mealTimes.includes(value)),
    tags: [...tags],
    address,
    mapsText,
    lat,
    lng,
    visitedMonth,
    note,
    hidden,
  }
}

export function readDraftEntry(raw: unknown): PlaceDraftEntry | null {
  if (!isDict(raw)) return null
  const { placeId, baseVersion } = raw
  const draft = readDraft(raw.draft)
  if (!draft || !isId(placeId) || (baseVersion !== null && !isVersion(baseVersion))) return null
  return { draft, placeId, baseVersion }
}

/** Đọc bảng khóa thành giá trị, bỏ mục mà read không nhận. */
function readRecord<T>(raw: unknown, read: (value: unknown, key: string) => T | null): Record<string, T> {
  if (!isDict(raw)) return {}
  const entries: [string, T][] = []
  for (const [key, value] of Object.entries(raw)) {
    const item = read(value, key)
    if (item !== null) entries.push([key, item])
  }
  return Object.fromEntries(entries)
}

function readPendingCreate(raw: unknown): PendingCreate | null {
  if (!isDict(raw) || !isToken(raw.token) || typeof raw.title !== 'string') return null
  return { token: raw.token, title: raw.title }
}

function readEditRotation(raw: unknown, listId: string): PendingEditRotation | null {
  if (!isDict(raw)) return null
  const { oldToken, newToken } = raw
  if (!isToken(oldToken) || !isToken(newToken) || oldToken === newToken) return null
  return { listId, oldToken, newToken }
}

function readViewRotation(raw: unknown, listId: string): PendingViewRotation | null {
  if (!isDict(raw)) return null
  const { opId, expectedVersion } = raw
  if (!isId(opId) || !isVersion(expectedVersion)) return null
  return { listId, opId, expectedVersion }
}

function readIds(raw: unknown): string[] {
  return Array.isArray(raw) ? raw.filter(isId) : []
}

export interface PlacesStoreOptions {
  storage?: ModuleStorage
  /** Đồng hồ, để test cố định thời gian. */
  now?: () => number
  /** Nơi nghe sự kiện 'storage' từ tab khác. Mặc định là window nếu có. */
  eventTarget?: Pick<EventTarget, 'addEventListener'> | null
}

export interface PlacesStore {
  /** Mở gần nhất trước. */
  getSavedLists(): readonly SavedList[]
  getSavedList(listId: string): SavedList | null
  /** Token sửa đang giữ của danh sách, null nếu máy này chỉ có link xem hoặc chưa có gì. */
  editTokenFor(listId: string): string | null
  /**
   * Ghi nhớ danh sách vừa mở được. Đang giữ link sửa mà mở link xem thì vẫn giữ link sửa và cất kèm link xem. Token sửa
   * đổi thì lời nhắc giữ link bật lại (bản đã chép trước đó không còn dùng được) và link xem cất kèm bị bỏ.
   */
  rememberList(input: RememberInput): RememberResult
  /** Bỏ khỏi máy này, cùng bản nháp và thao tác đang chờ của danh sách. Không đụng tới server. */
  forgetList(listId: string): void
  markEditLinkSaved(listId: string): void
  /** Sau khi server xác nhận đổi link sửa: chuyển mục đã lưu sang token mới và bỏ lần đổi đang chờ. */
  replaceEditToken(listId: string, oldToken: string, newToken: string): void

  getLastCity(): string | null
  setLastCity(city: string): void

  getDraft(listId: string, key: string): PlaceDraftEntry | null
  setDraft(listId: string, key: string, entry: PlaceDraftEntry): void
  clearDraft(listId: string, key: string): void
  /** Quán đã lưu hoặc đã xóa trên server: bỏ mọi bản nháp của nó. */
  clearDraftsForPlace(listId: string, placeId: string): void
  hasDrafts(listId: string): boolean

  getPendingCreate(): PendingCreate | null
  /**
   * Ghi xuống máy ý định tạo danh sách TRƯỚC khi gọi server. Đang chờ cùng tên thì trả lần đó (gửi lại đúng token),
   * khác tên thì thay bằng candidate.
   */
  beginCreate(candidate: PendingCreate): PendingCreate
  /** Chỉ bỏ nếu lần đang chờ đúng là token này. */
  clearPendingCreate(token: string): void

  getPendingEditRotation(listId: string): PendingEditRotation | null
  /** Đang chờ cho cùng token cũ thì trả lần đó (bỏ qua candidate), để mọi lần gửi lại dùng một token mới. */
  beginEditRotation(listId: string, oldToken: string, candidateNewToken: string): PendingEditRotation
  clearPendingEditRotation(listId: string, newToken: string): void

  getPendingViewRotation(listId: string): PendingViewRotation | null
  /** Đang chờ cho cùng expectedVersion thì trả lần đó: bấm lại sau khi mất phản hồi không đổi link thêm lần nữa. */
  beginViewRotation(listId: string, expectedVersion: number, candidateOpId: string): PendingViewRotation
  clearPendingViewRotation(listId: string, opId: string): void

  getOwned(): readonly string[]
  /** Danh sách vừa tạo hoặc vừa nhận vào tài khoản. */
  markOwned(listId: string): void
  /**
   * Khớp máy với pl_my_lists: thêm danh sách chưa có, nâng mục chỉ xem thành mục sửa, thay link sửa đã chết
   * (deadTokens) bằng id, và bỏ mục mở bằng tài khoản mà server không còn trả.
   */
  adoptAccountLists(lists: readonly { id: string; title: string }[], deadTokens: ReadonlySet<string>): void
  /**
   * Đăng xuất: bỏ mọi danh sách của tài khoản khỏi máy, cùng bản nháp và thao tác đang chờ. Từ đó tới resumeAccount,
   * adoptAccountLists không làm gì, ở mọi tab: app còn đang đăng xuất mà phiên vẫn là người cũ.
   */
  clearAccountData(): void
  /** Đã đăng nhập (lại): nhận danh sách của tài khoản như thường. */
  resumeAccount(): void
  /** Đổi sau mỗi lần clearAccountData, để câu trả lời của tài khoản cũ về muộn bị bỏ. */
  accountGeneration(): number

  subscribe(listener: () => void): () => void
}

interface State {
  lists: readonly SavedList[]
  lastCity: string | null
  drafts: Readonly<Record<string, PlaceDraftEntry>>
  create: PendingCreate | null
  editRotations: Readonly<Record<string, PendingEditRotation>>
  viewRotations: Readonly<Record<string, PendingViewRotation>>
  owned: readonly string[]
  /** Khác null: vừa xóa dữ liệu tài khoản, chưa đăng nhập lại. Là chuỗi vì commit bỏ khóa có giá trị "rỗng". */
  wiped: string | null
}

type StateKey = keyof State

function without<T>(record: Readonly<Record<string, T>>, key: string): Record<string, T> {
  return Object.fromEntries(Object.entries(record).filter(([name]) => name !== key))
}

/** Giá trị của đúng khóa đó, không đi lên prototype: id như "constructor" trên URL không được trả về hàm của Object. */
function own<T>(record: Readonly<Record<string, T>>, key: string): T | undefined {
  return Object.hasOwn(record, key) ? record[key] : undefined
}

const draftKey = (listId: string, key: string) => `${listId}/${key}`

function isEmptyValue(value: State[StateKey]): boolean {
  return value === null || Object.keys(value).length === 0
}

export function createPlacesStore(options: PlacesStoreOptions = {}): PlacesStore {
  const storage = options.storage ?? createModuleStorage('places')
  const now = options.now ?? Date.now
  const eventTarget =
    options.eventTarget === undefined ? (typeof window === 'undefined' ? null : window) : options.eventTarget

  let state: State | null = null
  let generation = 0
  const listeners = new Set<() => void>()

  const load = <K extends StateKey>(key: K): unknown => storage.get<unknown>(KEYS[key], null)

  const current = (): State => {
    if (state === null) {
      const lastCity = load('lastCity')
      state = {
        lists: readSavedLists(load('lists')),
        lastCity: typeof lastCity === 'string' && lastCity !== '' ? lastCity : null,
        drafts: readRecord(load('drafts'), readDraftEntry),
        create: readPendingCreate(load('create')),
        editRotations: readRecord(load('editRotations'), readEditRotation),
        viewRotations: readRecord(load('viewRotations'), readViewRotation),
        owned: readIds(load('owned')),
        wiped: load('wiped') === 'yes' ? 'yes' : null,
      }
    }
    return state
  }

  /** Cập nhật bộ nhớ, ghi các phần đã đổi xuống storage, rồi báo cho người đang nghe. */
  const commit = (changes: Partial<State>) => {
    state = { ...current(), ...changes }
    for (const key of Object.keys(changes) as StateKey[]) {
      const value = state[key]
      if (isEmptyValue(value)) storage.remove(KEYS[key])
      else storage.set(KEYS[key], value)
    }
    listeners.forEach((listener) => listener())
  }

  /** Tab khác ghi vào localStorage thì bỏ bộ nhớ đệm, lần đọc sau sẽ nạp lại. */
  const onStorageEvent = (event: Event) => {
    const key = (event as StorageEvent).key
    if (typeof key === 'string' && !key.startsWith(STORAGE_PREFIX)) return
    state = null
    listeners.forEach((listener) => listener())
  }
  // Nghe từ lúc tạo store, không theo số component đang nghe: bộ nhớ đệm còn lại sau khi rời trang Quán ăn, mà mỗi lần
  // ghi lại đè cả mảng danh sách, nên bỏ lỡ một lần ghi của tab khác là xóa mất link sửa tab đó vừa lưu.
  eventTarget?.addEventListener('storage', onStorageEvent)

  const find = (listId: string) => current().lists.find((list) => list.listId === listId)

  const withList = (entry: SavedList) =>
    [entry, ...current().lists.filter((list) => list.listId !== entry.listId)].sort(
      (a, b) => b.lastOpenedAt - a.lastOpenedAt,
    )

  const forget = (listId: string) => {
    const snapshot = current()
    const prefix = draftKey(listId, '')
    commit({
      lists: snapshot.lists.filter((list) => list.listId !== listId),
      drafts: Object.fromEntries(Object.entries(snapshot.drafts).filter(([key]) => !key.startsWith(prefix))),
      editRotations: without(snapshot.editRotations, listId),
      viewRotations: without(snapshot.viewRotations, listId),
      // Không thì lần khôi phục sau lại đưa danh sách vừa bỏ quay về.
      ...(snapshot.create && snapshot.create.token === find(listId)?.token ? { create: null } : {}),
    })
  }

  return {
    getSavedLists: () => current().lists,

    getSavedList: (listId) => find(listId) ?? null,

    editTokenFor(listId) {
      const list = find(listId)
      return list?.role === 'edit' ? list.token : null
    },

    rememberList({ listId, role, token, title }) {
      if (!isId(listId)) return 'invalid'
      const byAccount = role === 'edit' && token === listId
      if (!isToken(token) && !byAccount) return 'invalid'
      const known = find(listId)
      const name = title.slice(0, PL_LIMITS.listTitle)
      if (known?.role === 'edit' && role === 'view') {
        commit({ lists: withList({ ...known, title: name, lastOpenedAt: now(), viewToken: token }) })
        return 'saved'
      }
      if (!known && role === 'view') {
        const viewed = current().lists.filter((list) => list.role === 'view').length
        if (viewed >= MAX_VIEW_LISTS) return 'full'
      }
      const sameToken = known?.token === token
      const entry: SavedList = {
        listId,
        role,
        token,
        title: name,
        lastOpenedAt: now(),
        editLinkSaved: byAccount || (sameToken ? known.editLinkSaved : false),
        // Link sửa khác nghĩa là cả hai link đã được đổi: link xem cất kèm cũng chết theo.
        ...(sameToken && known.viewToken ? { viewToken: known.viewToken } : {}),
      }
      // Đang giữ một token khác còn mở được thì lần đổi link đang chờ của token cũ không còn nghĩa gì.
      const stale = !sameToken && own(current().editRotations, listId) !== undefined
      commit({
        lists: withList(entry),
        ...(stale ? { editRotations: without(current().editRotations, listId) } : {}),
      })
      return 'saved'
    },

    forgetList: forget,

    markEditLinkSaved(listId) {
      const list = find(listId)
      if (list?.role !== 'edit' || list.editLinkSaved) return
      commit({ lists: withList({ ...list, editLinkSaved: true }) })
    },

    replaceEditToken(listId, oldToken, newToken) {
      if (!isToken(newToken) || oldToken === newToken) return
      const list = find(listId)
      const pending = own(current().editRotations, listId)
      const changes: Partial<State> = {}
      if (list?.role === 'edit' && list.token === oldToken) {
        // Đổi link sửa là đổi luôn link xem, nên bỏ link xem cất kèm.
        const { viewToken: _retired, ...kept } = list
        changes.lists = withList({ ...kept, token: newToken, editLinkSaved: false })
      }
      if (pending?.oldToken === oldToken) changes.editRotations = without(current().editRotations, listId)
      if (Object.keys(changes).length > 0) commit(changes)
    },

    getLastCity: () => current().lastCity,

    setLastCity(city) {
      const value = Array.from(city.trim()).slice(0, PLACE_LIMITS.city).join('')
      if (value !== (current().lastCity ?? '')) commit({ lastCity: value || null })
    },

    getDraft: (listId, key) => own(current().drafts, draftKey(listId, key)) ?? null,

    setDraft(listId, key, entry) {
      commit({ drafts: { ...current().drafts, [draftKey(listId, key)]: entry } })
    },

    clearDraft(listId, key) {
      if (own(current().drafts, draftKey(listId, key))) {
        commit({ drafts: without(current().drafts, draftKey(listId, key)) })
      }
    },

    clearDraftsForPlace(listId, placeId) {
      const prefix = draftKey(listId, '')
      const entries = Object.entries(current().drafts)
      const kept = entries.filter(([key, entry]) => !key.startsWith(prefix) || entry.placeId !== placeId)
      if (kept.length < entries.length) commit({ drafts: Object.fromEntries(kept) })
    },

    hasDrafts: (listId) => Object.keys(current().drafts).some((key) => key.startsWith(draftKey(listId, ''))),

    getPendingCreate: () => current().create,

    beginCreate(candidate) {
      if (!isToken(candidate.token)) throw new RangeError('Token tạo danh sách phải gồm 24 ký tự base64url')
      // Tab khác có thể vừa ghi mà tab này chưa nhận được sự kiện storage: đọc lại từ máy trước khi chọn token.
      const pending = current().create ?? readPendingCreate(load('create'))
      if (pending && pending.title === candidate.title) return pending
      commit({ create: candidate })
      return candidate
    },

    clearPendingCreate(token) {
      if (current().create?.token === token) commit({ create: null })
    },

    getPendingEditRotation: (listId) => own(current().editRotations, listId) ?? null,

    beginEditRotation(listId, oldToken, candidateNewToken) {
      if (!isToken(oldToken) || !isToken(candidateNewToken) || oldToken === candidateNewToken) {
        throw new RangeError('Token đổi link phải gồm 24 ký tự base64url và khác token cũ')
      }
      const pending =
        own(current().editRotations, listId) ?? own(readRecord(load('editRotations'), readEditRotation), listId)
      if (pending && pending.oldToken === oldToken) return pending
      const next = { listId, oldToken, newToken: candidateNewToken }
      commit({ editRotations: { ...current().editRotations, [listId]: next } })
      return next
    },

    clearPendingEditRotation(listId, newToken) {
      if (own(current().editRotations, listId)?.newToken === newToken) {
        commit({ editRotations: without(current().editRotations, listId) })
      }
    },

    getPendingViewRotation: (listId) => own(current().viewRotations, listId) ?? null,

    beginViewRotation(listId, expectedVersion, candidateOpId) {
      const pending =
        own(current().viewRotations, listId) ?? own(readRecord(load('viewRotations'), readViewRotation), listId)
      // Khác version nghĩa là lần đang chờ đã xong hoặc đã lỗi thời: lần bấm này là một lần đổi mới.
      if (pending && pending.expectedVersion === expectedVersion) return pending
      const next = { listId, opId: candidateOpId, expectedVersion }
      commit({ viewRotations: { ...current().viewRotations, [listId]: next } })
      return next
    },

    clearPendingViewRotation(listId, opId) {
      if (own(current().viewRotations, listId)?.opId === opId) {
        commit({ viewRotations: without(current().viewRotations, listId) })
      }
    },

    getOwned: () => current().owned,

    markOwned(listId) {
      if (isId(listId) && !current().owned.includes(listId)) commit({ owned: [...current().owned, listId] })
    },

    adoptAccountLists(lists, deadTokens) {
      // Đọc thẳng từ máy: tab khác có thể vừa đăng xuất mà tab này chưa nhận sự kiện storage.
      if (current().wiped !== null || load('wiped') === 'yes') return
      const ids = new Set(lists.map((list) => list.id))
      const byId = new Map(current().lists.map((list) => [list.listId, list]))
      for (const entry of current().lists) {
        if (isAccountEntry(entry) && !ids.has(entry.listId)) forget(entry.listId)
      }
      const next = new Map(current().lists.map((list) => [list.listId, list]))
      for (const { id, title } of lists) {
        if (!isId(id)) continue
        const known = byId.get(id)
        const name = title.slice(0, PL_LIMITS.listTitle)
        const pendingRotation = own(current().editRotations, id) !== undefined
        if (known?.role === 'edit' && (pendingRotation || !deadTokens.has(known.token))) {
          next.set(id, { ...known, title: name })
          continue
        }
        const viewToken = known?.role === 'view' ? known.token : known?.viewToken
        next.set(id, {
          listId: id,
          role: 'edit',
          token: id,
          title: name,
          // Chưa mở lần nào trên máy này thì nằm cuối.
          lastOpenedAt: known?.lastOpenedAt ?? 0,
          editLinkSaved: true,
          ...(viewToken !== undefined && !deadTokens.has(viewToken) ? { viewToken } : {}),
        })
      }
      const updated = [...next.values()].sort((a, b) => b.lastOpenedAt - a.lastOpenedAt)
      const owned = [...new Set([...current().owned, ...ids])]
      const changes: Partial<State> = {}
      // Không đổi gì thì không ghi, để tham chiếu giữ nguyên.
      if (JSON.stringify(updated) !== JSON.stringify(current().lists)) changes.lists = updated
      if (owned.length !== current().owned.length) changes.owned = owned
      if (Object.keys(changes).length > 0) commit(changes)
    },

    clearAccountData() {
      generation += 1
      const mine = new Set([...current().owned, ...current().lists.filter(isAccountEntry).map((list) => list.listId)])
      for (const listId of mine) forget(listId)
      // Chỉ tài khoản mới tạo được danh sách, nên lần tạo dở cũng là của tài khoản đó.
      commit({ owned: [], create: null, wiped: 'yes' })
    },

    resumeAccount() {
      if (current().wiped !== null || load('wiped') === 'yes') commit({ wiped: null })
    },

    accountGeneration: () => generation,

    subscribe(listener) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
  }
}

/** Store dùng chung của app. */
export const placesStore: PlacesStore = createPlacesStore()
