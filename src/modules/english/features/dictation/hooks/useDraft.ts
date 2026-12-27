/** Nháp của một cảnh: ghi sau khi ngừng gõ 500ms, khi chấm, khi trang ẩn và khi rời trang. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { saveDraft } from '@/modules/english/features/dictation/data/dictation'
import { isBlank, type Draft } from '@/modules/english/features/dictation/domain/draft'

const SAVE_DELAY_MS = 500

export function useDraft(id: string, initial: Draft | null) {
  const [draft, setDraft] = useState(initial)
  const [saved, setSaved] = useState(false)
  const latest = useRef(initial)
  const dirty = useRef(false)
  const timer = useRef<number | undefined>(undefined)

  const flush = useCallback(() => {
    window.clearTimeout(timer.current)
    if (!dirty.current) return
    dirty.current = false
    const current = latest.current
    const keep = current && !isBlank(current) ? current : null
    saveDraft(id, keep)
    setSaved(keep !== null)
  }, [id])

  const change = useCallback(
    (next: Draft | null, when: 'soon' | 'now') => {
      latest.current = next
      dirty.current = true
      setDraft(next)
      setSaved(false)
      window.clearTimeout(timer.current)
      if (when === 'now') flush()
      else timer.current = window.setTimeout(flush, SAVE_DELAY_MS)
    },
    [flush],
  )

  /** Bài đã xong: bỏ lần ghi đang chờ, để lúc gỡ trang không ghi nháp trở lại. */
  const close = useCallback(() => {
    window.clearTimeout(timer.current)
    dirty.current = false
  }, [])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', flush)
    return () => {
      document.removeEventListener('visibilitychange', onHide)
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [flush])

  return { draft, change, saved, close }
}
