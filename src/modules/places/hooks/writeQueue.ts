/**
 * Các lần ghi vào cùng một danh sách chạy lần lượt, đúng thứ tự bắt đầu, kể cả việc đặt snapshot vào cache. Nhờ đó
 * phản hồi của lần ghi cũ không bao giờ về sau và đè lên lần ghi mới. Lần trước lỗi thì lần sau vẫn chạy.
 * (`scope` của TanStack Query không dùng được vì lúc dựng options chưa biết token.)
 */
import type { QueryClient } from '@tanstack/react-query'

/** Mỗi QueryClient một bộ đuôi hàng đợi, dùng chung cho mọi hook của client đó. */
const queues = new WeakMap<QueryClient, Map<string, Promise<unknown>>>()

export function enqueueWrite<T>(queryClient: QueryClient, token: string, task: () => Promise<T>): Promise<T> {
  let tails = queues.get(queryClient)
  if (!tails) {
    tails = new Map()
    queues.set(queryClient, tails)
  }
  const map = tails
  const result = (map.get(token) ?? Promise.resolve()).then(() => task())
  // Đuôi nuốt lỗi để lần sau vẫn chạy; người gọi vẫn nhận nguyên lỗi từ result.
  const tail = result.catch(() => undefined)
  map.set(token, tail)
  void tail.then(() => {
    if (map.get(token) === tail) map.delete(token)
  })
  return result
}
