/** Kết quả các bài hội thoại (khóa talk). Nằm ở nền vì cả Hội thoại lẫn Mẫu câu đều đọc. */
import { createSlice, type Slice } from '@/modules/english/data/slice'
import { isIsoDate } from '@/shared/lib/date'

export interface TalkResult {
  /** Ngày làm xong gần nhất. */
  done: string
  /** Số lượt đáp đúng ngay cao nhất. Bài có thể đổi số lượt, nơi hiển thị không cho vượt total. */
  best: number
  total: number
}

export type TalkMap = Readonly<Record<string, TalkResult>>

const isCount = (value: unknown, min: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= min

function readResult(raw: unknown): TalkResult | null {
  if (typeof raw !== 'object' || raw === null) return null
  const { done, best, total } = raw as Record<string, unknown>
  if (typeof done !== 'string' || !isIsoDate(done) || !isCount(best, 0) || !isCount(total, 1)) return null
  return { done, best, total }
}

/** Id lạ vẫn giữ: có thể do bản app mới hơn ghi. */
export function readTalk(raw: unknown): TalkMap {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return {}
  return Object.fromEntries(
    Object.entries(raw).flatMap(([id, value]) => {
      const result = readResult(value)
      return result ? [[id, result] as const] : []
    }),
  )
}

export const talkSlice: Slice<TalkMap> = createSlice('talk', readTalk)

export function saveTalk(id: string, correct: number, total: number, today: string): void {
  talkSlice.update((current) => ({
    ...current,
    [id]: { done: today, best: Math.max(current[id]?.best ?? 0, correct), total },
  }))
}
