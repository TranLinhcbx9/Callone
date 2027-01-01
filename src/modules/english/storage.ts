/**
 * Dữ liệu trên máy của module Học tiếng Anh (localStorage, tiền tố callone:english:):
 * - progress: mức nhớ và ngày ôn của từng từ, theo id.
 * - words: từ người dùng tự thêm.
 * - settings: số từ mới mỗi ngày, đọc to, chủ đề tạm tắt.
 * - days: những ngày đã làm xong một bài, để tính chuỗi ngày.
 *
 * Chỉ lưu xuống máy khi đã đăng nhập (data/accountStorage.ts) và được đồng bộ với tài khoản (data/sync.ts).
 * Dữ liệu đọc ra được kiểm hình dạng, phần hỏng bị bỏ.
 * Trước khi ghi đọc lại bản trong máy để không đè lên phần tab khác vừa ghi. getState trả cùng một tham chiếu khi
 * không đổi và có subscribe, dùng được với useSyncExternalStore.
 */
import { accountStorage } from '@/modules/english/data/accountStorage'
import {
  DEFAULT_SETTINGS,
  NEW_PER_DAY,
  OWN_TOPIC_ID,
  type NewPerDay,
  type Progress,
  type ProgressMap,
  type Settings,
  type Word,
} from '@/modules/english/domain/types'
import { MAX_BOX } from '@/modules/english/domain/schedule'
import { isIsoDate } from '@/shared/lib/date'
import type { ModuleStorage } from '@/shared/lib/storage'

export interface EnglishState {
  progress: ProgressMap
  /** Từ người dùng tự thêm, theo thứ tự thêm. */
  words: readonly Word[]
  settings: Settings
  days: readonly string[]
}

/** Đủ để hoàn tác việc xóa một từ. */
export interface RemovedWord {
  word: Word
  progress: Progress | null
  index: number
}

const STORAGE_PREFIX = 'callone:english:'
const OWNER_KEY = 'callone:account:owner'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

const isDate = (value: unknown): value is string => typeof value === 'string' && isIsoDate(value)

function readEntry(raw: unknown): Progress | null {
  if (!isRecord(raw) || !isDate(raw.since)) return null
  if (raw.status === 'known') return { status: 'known', since: raw.since }
  const { box, due } = raw
  if (raw.status !== 'learning' || !isDate(due)) return null
  if (typeof box !== 'number' || !Number.isInteger(box) || box < 1 || box > MAX_BOX) return null
  return { status: 'learning', box, due, since: raw.since }
}

export function readProgress(raw: unknown): ProgressMap {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, value]) => {
      const entry = readEntry(value)
      return entry ? [[id, entry] as const] : []
    }),
  )
}

const text = (value: unknown): string => (typeof value === 'string' ? value.trim() : '')

function readWord(raw: unknown): Word | null {
  if (!isRecord(raw)) return null
  const id = text(raw.id)
  const en = text(raw.en)
  const vi = text(raw.vi)
  if (!id || !en || !vi) return null
  const example = text(raw.example)
  const exampleVi = text(raw.exampleVi)
  return { id, en, vi, ...(example ? { example } : {}), ...(exampleVi ? { exampleVi } : {}), topicId: OWN_TOPIC_ID }
}

function readWords(raw: unknown): Word[] {
  if (!Array.isArray(raw)) return []
  const byId = new Map<string, Word>()
  for (const item of raw) {
    const word = readWord(item)
    if (word) byId.set(word.id, word)
  }
  return [...byId.values()]
}

function readSettings(raw: unknown): Settings {
  if (!isRecord(raw)) return DEFAULT_SETTINGS
  const { newPerDay, autoSpeak, disabledTopics } = raw
  return {
    newPerDay: NEW_PER_DAY.includes(newPerDay as NewPerDay) ? (newPerDay as NewPerDay) : DEFAULT_SETTINGS.newPerDay,
    autoSpeak: typeof autoSpeak === 'boolean' ? autoSpeak : DEFAULT_SETTINGS.autoSpeak,
    disabledTopics: Array.isArray(disabledTopics) ? disabledTopics.filter((id): id is string => typeof id === 'string') : [],
  }
}

function readDays(raw: unknown): string[] {
  return Array.isArray(raw) ? [...new Set(raw.filter(isDate))].sort() : []
}

const READERS = { progress: readProgress, words: readWords, settings: readSettings, days: readDays } as const

export interface EnglishStoreOptions {
  storage?: ModuleStorage
  /** Nơi nghe sự kiện 'storage' từ tab khác. Mặc định là window nếu có. */
  eventTarget?: Pick<EventTarget, 'addEventListener' | 'removeEventListener'> | null
}

export interface EnglishStore {
  getState(): EnglishState
  /** null: bỏ tiến độ, từ đó thành từ mới. */
  setProgress(id: string, progress: Progress | null): void
  /** Thêm mới, hoặc thay từ cùng id tại chỗ. */
  saveWord(word: Word): void
  removeWord(id: string): RemovedWord | null
  restoreWord(removed: RemovedWord): void
  updateSettings(patch: Partial<Settings>): void
  recordDay(date: string): void
  subscribe(listener: () => void): () => void
}

export function createEnglishStore(options: EnglishStoreOptions = {}): EnglishStore {
  const storage = options.storage ?? accountStorage
  const eventTarget =
    options.eventTarget === undefined ? (typeof window === 'undefined' ? null : window) : options.eventTarget

  let state: EnglishState | null = null
  const listeners = new Set<() => void>()
  const notify = () => listeners.forEach((listener) => listener())

  const current = (): EnglishState => {
    state ??= {
      progress: readProgress(storage.get<unknown>('progress', null)),
      words: readWords(storage.get<unknown>('words', null)),
      settings: readSettings(storage.get<unknown>('settings', null)),
      days: readDays(storage.get<unknown>('days', null)),
    }
    return state
  }

  /** Bản mới nhất của một phần: trong máy nếu đọc được, không thì bản đang nhớ (trình duyệt chặn lưu). */
  const latest = <K extends keyof EnglishState>(key: K): EnglishState[K] => {
    const stored = storage.get<unknown>(key, null)
    return stored === null ? current()[key] : (READERS[key](stored) as EnglishState[K])
  }

  const commit = (patch: Partial<EnglishState>) => {
    state = { ...current(), ...patch }
    for (const [key, value] of Object.entries(patch)) storage.set(key, value)
    notify()
  }

  const withProgress = (id: string, progress: Progress | null): ProgressMap => {
    const next = { ...latest('progress') }
    if (progress) next[id] = progress
    else delete next[id]
    return next
  }

  // Nghe suốt đời store: nếu chỉ nghe khi có màn hình đăng ký thì bản nhớ cũ đi mà không hay.
  eventTarget?.addEventListener('storage', (event) => {
    const key = (event as StorageEvent).key
    // Đổi chủ máy ở tab khác thì kho đang đọc cũng đổi.
    if (typeof key === 'string' && !key.startsWith(STORAGE_PREFIX) && key !== OWNER_KEY) return
    state = null
    notify()
  })

  return {
    getState: current,

    setProgress(id, progress) {
      commit({ progress: withProgress(id, progress) })
    },

    saveWord(word) {
      const words = latest('words')
      const exists = words.some((item) => item.id === word.id)
      commit({ words: exists ? words.map((item) => (item.id === word.id ? word : item)) : [...words, word] })
    },

    removeWord(id) {
      const words = latest('words')
      const index = words.findIndex((word) => word.id === id)
      const word = words[index]
      if (!word) return null
      const progress = latest('progress')[id] ?? null
      commit({ words: words.filter((item) => item.id !== id), progress: withProgress(id, null) })
      return { word, progress, index }
    },

    restoreWord({ word, progress, index }) {
      const words = latest('words').filter((item) => item.id !== word.id)
      words.splice(index, 0, word)
      commit({ words, progress: withProgress(word.id, progress) })
    },

    updateSettings(patch) {
      commit({ settings: { ...latest('settings'), ...patch } })
    },

    recordDay(date) {
      const days = latest('days')
      if (days.includes(date)) return
      commit({ days: [...days, date].sort() })
    },

    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

/** Store dùng chung của module. */
export const englishStore: EnglishStore = createEnglishStore()
