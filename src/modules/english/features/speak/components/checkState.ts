import type { Judgement } from '@/modules/english/features/speak/domain/meaning'

/** Chữ đã gõ và kết quả so ý của một lượt. Chỉ nằm trong bộ nhớ, không lưu. */
export interface Check {
  open: boolean
  text: string
  result: Judgement | null
  /** Chữ do máy nghe ra, không phải người học gõ. */
  heard?: boolean
}

export const EMPTY_CHECK: Check = { open: false, text: '', result: null }

export function hearingWording(check: Check): string {
  return check.heard ? 'Máy nghe bạn nói. Sai chữ thì sửa rồi so lại' : 'Gõ câu bạn vừa nói để so ý'
}
