import { useSyncExternalStore } from 'react'
import { todayIsoDate } from '@/shared/lib/date'

/** App để mở qua đêm không tự vẽ lại: xem lại ngày khi app hiện lên và định kỳ. */
function subscribe(listener: () => void): () => void {
  const timer = window.setInterval(listener, 30_000)
  document.addEventListener('visibilitychange', listener)
  window.addEventListener('pageshow', listener)
  return () => {
    window.clearInterval(timer)
    document.removeEventListener('visibilitychange', listener)
    window.removeEventListener('pageshow', listener)
  }
}

/** Hôm nay theo giờ Việt Nam, đổi ngay khi qua nửa đêm. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, () => todayIsoDate())
}
