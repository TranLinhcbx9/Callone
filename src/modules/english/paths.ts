import type { Mode } from '@/modules/english/domain/session'

/** Đường dẫn của module. */
export const englishPaths = {
  home: () => '/english',
  learn: (mode: Mode = 'today') => (mode === 'today' ? '/english/learn' : `/english/learn?mode=${mode}`),
  words: () => '/english/words',
  /** listId là id chủ đề, hoặc 'mine' cho từ tự thêm. */
  list: (listId: string) => `/english/words/${listId}`,
} as const

export function parseMode(value: string | null): Mode {
  return value === 'more' || value === 'practice' ? value : 'today'
}
