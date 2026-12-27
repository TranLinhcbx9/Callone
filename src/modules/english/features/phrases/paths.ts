/** Đường dẫn của Mẫu câu. Không import nội dung: trang chính và route dùng file này. */
import type { Mode } from '@/modules/english/domain/session'

export const phrasesPaths = {
  list: () => '/english/phrases',
  review: (mode: Mode = 'today') =>
    mode === 'today' ? '/english/phrases/review' : `/english/phrases/review?mode=${mode}`,
} as const
