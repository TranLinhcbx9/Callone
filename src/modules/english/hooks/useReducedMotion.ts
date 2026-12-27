import { useMediaQuery } from '@/shared/hooks/useMediaQuery'

/** Người dùng bật "giảm chuyển động". Cần cho những độ trễ do JS giữ, CSS không rút ngắn được. */
export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)')
}
