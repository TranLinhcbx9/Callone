import { useEffect, useRef } from 'react'

/** Gọi khi trang bị ẩn hoặc sắp rời đi: phải tắt micro và tiếng ngay. */
export function usePageHidden(onHidden: () => void): void {
  const latest = useRef(onHidden)
  useEffect(() => {
    latest.current = onHidden
  })
  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') latest.current()
    }
    const onPageHide = () => latest.current()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [])
}
