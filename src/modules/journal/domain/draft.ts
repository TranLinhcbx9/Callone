/**
 * Bản nháp của một ngày đổi thế nào khi gõ, khi Lưu trên máy và khi đẩy lên Drive. Tách riêng để không bước nào làm
 * mất chữ hay quên đoạn đã gửi.
 */
import { sanitizeText, type Draft } from '@/modules/journal/domain/entry'

/** Bỏ nháp khi chẳng còn gì để giữ. */
const orNull = (draft: Draft): Draft | null => (draft.text.trim() === '' && draft.queue.length === 0 ? null : draft)

/** Sau một lần gõ. */
export function draftTyped(current: Draft | null, text: string): Draft | null {
  const queue = current?.queue ?? []
  return text === '' && queue.length === 0 ? null : { text, queue }
}

/** Bấm Lưu: chốt chữ trong ô thành một đoạn chờ lên Drive, kèm giờ viết. */
export function draftKept(current: Draft | null, time: string): Draft | null {
  const text = sanitizeText(current?.text ?? '')
  if (!current || text === '') return current
  return { text: '', queue: [...current.queue, { time, text, sent: false }] }
}

/**
 * Đưa một đoạn chờ về ô viết để sửa. Ô đang có chữ thì thôi. Đoạn đã từng gửi cũng thôi: Drive có thể đã nhận, sửa
 * rồi gửi lại sẽ thành ghi hai lần.
 */
export function draftTakenBack(current: Draft | null, index: number): Draft | null {
  const block = current?.queue[index]
  if (!current || !block || block.sent || current.text.trim() !== '') return current
  return { text: block.text, queue: current.queue.filter((_, at) => at !== index) }
}

/** Ngay trước khi gửi đoạn đầu hàng: nhớ là đã gửi. */
export function draftSending(current: Draft): Draft {
  return { ...current, queue: current.queue.map((block, at) => (at === 0 ? { ...block, sent: true } : block)) }
}

/** Sau khi Drive đã nhận đoạn đầu hàng. */
export function draftSent(current: Draft): Draft | null {
  return orNull({ text: current.text, queue: current.queue.slice(1) })
}
