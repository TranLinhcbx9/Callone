/** Khóa dictation: cách chép dùng gần nhất, nháp đang dở và điểm của từng cảnh. */
// Chỉ import kiểu từ domain: thuật toán chấm không được vào gói của trang chính.
import { createSlice, type Slice } from '@/modules/english/data/slice'
import type { Draft, Mode } from '@/modules/english/features/dictation/domain/draft'
import { isIsoDate } from '@/shared/lib/date'

export interface SceneResult {
  date: string
  /** % ở lần chấm đầu cao nhất. */
  best: number
}

export interface DictationData {
  mode: Mode
  drafts: Readonly<Record<string, Draft>>
  done: Readonly<Record<string, SceneResult>>
}

type Json = Record<string, unknown>

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const isIndex = (value: unknown): value is number => typeof value === 'number' && Number.isInteger(value) && value >= 0
const isTexts = (value: unknown): value is string[] => Array.isArray(value) && value.every((item) => typeof item === 'string')

function readDraft(raw: unknown): Draft | null {
  if (!isRecord(raw)) return null
  const { rev, mode, passage, first, lines, line, revealed } = raw
  if (!isIndex(rev) || (mode !== 'whole' && mode !== 'line') || typeof passage !== 'string') return null
  if (!isTexts(first) || !isTexts(lines) || !isIndex(line) || !Array.isArray(revealed) || !revealed.every(isIndex)) return null
  return { rev, mode, passage, first, lines, line, revealed }
}

function readResult(raw: unknown): SceneResult | null {
  if (!isRecord(raw)) return null
  const { date, best } = raw
  if (typeof date !== 'string' || !isIsoDate(date) || !isIndex(best) || best > 100) return null
  return { date, best }
}

/** Bỏ riêng phần hỏng. Id lạ vẫn giữ: có thể do bản app mới hơn ghi. */
function readMap<T>(raw: unknown, read: (value: unknown) => T | null): Record<string, T> {
  if (!isRecord(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, value]) => {
      const item = read(value)
      return item ? [[id, item] as const] : []
    }),
  )
}

export function readDictation(raw: unknown): DictationData {
  const data = isRecord(raw) ? raw : {}
  return {
    mode: data.mode === 'line' ? 'line' : 'whole',
    drafts: readMap(data.drafts, readDraft),
    done: readMap(data.done, readResult),
  }
}

/** Không đổi gì thì trả đúng `data`. */
export function withDraft(data: DictationData, id: string, draft: Draft | null): DictationData {
  if (draft) return data.drafts[id] === draft ? data : { ...data, drafts: { ...data.drafts, [id]: draft } }
  if (!Object.hasOwn(data.drafts, id)) return data
  const drafts = { ...data.drafts }
  delete drafts[id]
  return { ...data, drafts }
}

export function withDone(data: DictationData, id: string, percent: number, today: string): DictationData {
  const old = Object.hasOwn(data.done, id) ? data.done[id] : undefined
  const best = Math.max(old?.best ?? 0, percent)
  const date = old && old.date > today ? old.date : today
  if (old && old.best === best && old.date === date) return data
  return { ...data, done: { ...data.done, [id]: { date, best } } }
}

export const dictationSlice: Slice<DictationData> = createSlice('dictation', readDictation)

export function saveDraft(id: string, draft: Draft | null): void {
  dictationSlice.update((data) => withDraft(data, id, draft))
}

export function saveMode(mode: Mode): void {
  dictationSlice.update((data) => (data.mode === mode ? data : { ...data, mode }))
}

/** Xong cảnh: xóa nháp; `percent` null (chưa chấm lần nào) thì không ghi điểm. */
export function finishScene(id: string, percent: number | null, today: string): void {
  dictationSlice.update((data) => {
    const cleared = withDraft(data, id, null)
    return percent === null ? cleared : withDone(cleared, id, percent, today)
  })
}
