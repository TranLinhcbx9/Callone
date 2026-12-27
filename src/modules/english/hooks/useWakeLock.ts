import { useEffect } from 'react'

/** Giữ màn hình sáng khi `active`. Máy không hỗ trợ hoặc từ chối (pin yếu) thì bỏ qua, bài học vẫn chạy. */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    if (!active || !('wakeLock' in navigator)) return
    let stopped = false
    let lock: WakeLockSentinel | null = null
    const release = (sentinel: WakeLockSentinel) => void sentinel.release().catch(() => {})

    const request = async () => {
      if (document.visibilityState !== 'visible') return
      try {
        const sentinel = await navigator.wakeLock.request('screen')
        // Xin được sau khi đã tắt thì thả ngay, nếu không màn hình sáng mãi.
        if (stopped) return release(sentinel)
        if (lock) release(lock)
        lock = sentinel
      } catch {
        // Không giữ được màn hình thì thôi.
      }
    }

    // Trình duyệt tự thả khi trang bị ẩn: hiện lại thì xin lại.
    const onVisibility = () => void request()
    void request()
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      stopped = true
      document.removeEventListener('visibilitychange', onVisibility)
      if (lock) release(lock)
    }
  }, [active])
}
