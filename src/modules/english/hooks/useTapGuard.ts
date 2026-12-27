import { useCallback, useEffect, useRef, type MouseEvent } from 'react'

/** Cú chạm đến sớm hơn chừng này sau khi màn đổi là cú thứ hai của một lần bấm đúp. */
const TAP_GUARD_MS = 350

/**
 * Trả về hàm hỏi "có bỏ qua cú chạm này không". `changeKey` đổi là lúc nội dung dưới ngón tay đổi.
 * Phải tính theo thời gian: iPhone báo detail = 1 cho cả hai cú, và cú thứ hai có thể rơi trúng nút khác.
 */
export function useTapGuard(changeKey: unknown): (event: MouseEvent) => boolean {
  const changedAt = useRef(0)
  useEffect(() => {
    changedAt.current = performance.now()
  }, [changeKey])
  return useCallback((event: MouseEvent) => event.detail > 1 || performance.now() - changedAt.current < TAP_GUARD_MS, [])
}
