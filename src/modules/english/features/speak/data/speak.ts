/** Dữ liệu trên máy của Luyện nói (khóa speak). Không lưu âm thanh, chữ đã gõ hay kết quả so ý. */
import { createSlice, type Slice } from '@/modules/english/data/slice'
import { isIsoDate } from '@/shared/lib/date'

export interface SpeakData {
  /** Id bài -> ngày xong gần nhất của cuộc nói chuyện. */
  done: Readonly<Record<string, string>>
  /** Id mẫu câu cần luyện thêm, mới nhất ở cuối. */
  again: readonly string[]
  stepwise: boolean
  autoEnd: boolean
  /** Người dùng đã đồng ý cho trình duyệt nghe giọng thành chữ. */
  hearing: boolean
}

export const DEFAULT_SPEAK: SpeakData = { done: {}, again: [], stepwise: false, autoEnd: true, hearing: false }
export const MAX_AGAIN = 60

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value)

/** Hỏng trường nào bỏ trường đó. Id lạ vẫn giữ: có thể do bản app mới hơn ghi. */
export function readSpeak(raw: unknown): SpeakData {
  if (!isRecord(raw)) return DEFAULT_SPEAK
  const { done, again, stepwise, autoEnd, hearing } = raw
  const dates = isRecord(done)
    ? Object.entries(done).filter((entry): entry is [string, string] => typeof entry[1] === 'string' && isIsoDate(entry[1]))
    : []
  const ids = Array.isArray(again) ? again.filter((id): id is string => typeof id === 'string' && id !== '') : []
  return {
    done: Object.fromEntries(dates),
    again: ids.filter((id, index) => ids.lastIndexOf(id) === index).slice(-MAX_AGAIN),
    stepwise: typeof stepwise === 'boolean' ? stepwise : DEFAULT_SPEAK.stepwise,
    autoEnd: typeof autoEnd === 'boolean' ? autoEnd : DEFAULT_SPEAK.autoEnd,
    // Chỉ đúng true mới bật: đây là một lời đồng ý.
    hearing: hearing === true,
  }
}

export function withDone(data: SpeakData, id: string, today: string): SpeakData {
  return data.done[id] === today ? data : { ...data, done: { ...data.done, [id]: today } }
}

/** need: xuống cuối danh sách; không thì gỡ ra. Không đổi gì thì trả đúng `data`. */
export function withAgain(data: SpeakData, phraseId: string, need: boolean): SpeakData {
  const others = data.again.filter((id) => id !== phraseId)
  if (!need) return others.length === data.again.length ? data : { ...data, again: others }
  if (data.again.at(-1) === phraseId) return data
  return { ...data, again: [...others, phraseId].slice(-MAX_AGAIN) }
}

export const speakSlice: Slice<SpeakData> = createSlice('speak', readSpeak)

export function markDone(id: string, today: string): void {
  speakSlice.update((data) => withDone(data, id, today))
}

export function setAgain(phraseId: string, need: boolean): void {
  speakSlice.update((data) => withAgain(data, phraseId, need))
}

export function setStepwise(on: boolean): void {
  speakSlice.update((data) => (data.stepwise === on ? data : { ...data, stepwise: on }))
}

export function setAutoEnd(on: boolean): void {
  speakSlice.update((data) => (data.autoEnd === on ? data : { ...data, autoEnd: on }))
}

export function setHearing(on: boolean): void {
  speakSlice.update((data) => (data.hearing === on ? data : { ...data, hearing: on }))
}
