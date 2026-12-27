/** Khóa listen: những câu nghe sai, để lượt sau hỏi lại. */
import { createSlice, type Slice } from '@/modules/english/data/slice'

export interface ListenData {
  /** Id câu nghe sai, mới nhất ở cuối. */
  missed: readonly string[]
}

export const MAX_MISSED = 60

/** Không lọc theo dạng id: id lạ có thể do bản app mới hơn ghi. */
export function readListen(raw: unknown): ListenData {
  const list = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>).missed : null
  if (!Array.isArray(list)) return { missed: [] }
  const ids = list.filter((id): id is string => typeof id === 'string' && id !== '')
  // Trùng thì giữ lần xuất hiện cuối.
  return { missed: ids.filter((id, index) => ids.lastIndexOf(id) === index).slice(-MAX_MISSED) }
}

/** Đúng thì ra khỏi danh sách, sai thì xuống cuối. Không đổi gì thì trả đúng `data`. */
export function withAnswer(data: ListenData, id: string, correct: boolean): ListenData {
  if (correct) {
    return data.missed.includes(id) ? { missed: data.missed.filter((item) => item !== id) } : data
  }
  if (data.missed.at(-1) === id) return data
  return { missed: [...data.missed.filter((item) => item !== id), id].slice(-MAX_MISSED) }
}

export const listenSlice: Slice<ListenData> = createSlice('listen', readListen)
