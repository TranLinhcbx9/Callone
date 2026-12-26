/**
 * Bản nháp của một ngày đổi thế nào khi gõ và khi lưu. Tách riêng để không bước nào làm mất chữ hay quên đoạn đã
 * gửi.
 */
import type { Draft, PendingBlock } from '@/modules/journal/domain/entry'

/** Sau một lần gõ. Ô trống vẫn giữ đoạn đã gửi, để cắt rồi dán lại không thành ghi hai lần. */
export function draftTyped(current: Draft | null, text: string): Draft | null {
  const attempt = current?.attempt ?? null
  return text === '' && !attempt ? null : { text, attempt }
}

/** Ngay trước khi gửi: nhớ đoạn đó. Ô đã khác lúc bấm Lưu (gõ ở cửa sổ khác) thì giữ chữ mới. */
export function draftSending(current: Draft | null, pressed: string, block: PendingBlock): Draft {
  const text = current?.text === pressed ? block.text : (current?.text ?? '')
  return { text, attempt: block }
}

/** Sau khi Drive đã nhận. Ô còn chữ khác với chữ đã lưu thì giữ lại, không thì xóa nháp. */
export function draftSaved(current: Draft | null, saved: string): Draft | null {
  return current && current.text !== saved && current.text.trim() !== '' ? current : null
}
