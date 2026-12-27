/** Dữ liệu trên máy của Phản xạ (khóa quick): công tắc tính giờ, kỷ lục và các câu cần gặp lại. */
import { createSlice, type Slice } from '@/modules/english/data/slice'

export interface QuickData {
  timer: boolean
  /** Số câu đúng cao nhất của một lượt, 0 đến 10. */
  best: number
  /** Id câu sai hoặc hết giờ, cũ nhất đứng trước. */
  missed: readonly string[]
}

export const DEFAULT_QUICK: QuickData = { timer: true, best: 0, missed: [] }
export const MAX_MISSED = 60
const MAX_BEST = 10

/** Hỏng trường nào bỏ trường đó. Id lạ vẫn giữ: có thể do bản app mới hơn ghi. */
export function readQuick(raw: unknown): QuickData {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return DEFAULT_QUICK
  const { timer, best, missed } = raw as Record<string, unknown>
  const ids = Array.isArray(missed) ? missed.filter((id): id is string => typeof id === 'string' && id !== '') : []
  return {
    timer: typeof timer === 'boolean' ? timer : DEFAULT_QUICK.timer,
    best: typeof best === 'number' && Number.isInteger(best) && best >= 0 && best <= MAX_BEST ? best : 0,
    missed: ids.filter((id, index) => ids.lastIndexOf(id) === index).slice(-MAX_MISSED),
  }
}

/** Đúng thì ra khỏi danh sách, sai thì xuống cuối. Không đổi gì thì trả đúng `data`. */
export function withAnswer(data: QuickData, id: string, correct: boolean): QuickData {
  const others = data.missed.filter((item) => item !== id)
  if (correct) return others.length === data.missed.length ? data : { ...data, missed: others }
  if (data.missed.at(-1) === id) return data
  return { ...data, missed: [...others, id].slice(-MAX_MISSED) }
}

export function withBest(data: QuickData, score: number): QuickData {
  return score > data.best ? { ...data, best: score } : data
}

export const quickSlice: Slice<QuickData> = createSlice('quick', readQuick)

export function setTimer(on: boolean): void {
  quickSlice.update((data) => (data.timer === on ? data : { ...data, timer: on }))
}

export function saveAnswer(id: string, correct: boolean): void {
  quickSlice.update((data) => withAnswer(data, id, correct))
}

export function saveBest(score: number): void {
  quickSlice.update((data) => withBest(data, score))
}
