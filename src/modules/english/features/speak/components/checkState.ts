import type { Judgement } from '@/modules/english/features/speak/domain/meaning'

/** Chữ đã gõ và kết quả so ý của một lượt. Chỉ nằm trong bộ nhớ, không lưu. */
export interface Check {
  open: boolean
  text: string
  result: Judgement | null
}

export const EMPTY_CHECK: Check = { open: false, text: '', result: null }
