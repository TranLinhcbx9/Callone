/** Phát một cảnh: mỗi câu một lượt đọc theo vai, nghỉ một nhịp rồi câu kế. Không dùng pause() và resume(). */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { SceneLine } from '@/modules/english/features/dictation/content/types'
import { SLOW_RATE, useSpeech } from '@/modules/english/hooks/useSpeech'
import { useWakeLock } from '@/modules/english/hooks/useWakeLock'

const GAP_MS = 450

interface Playing {
  index: number
  /** Đang phát cả cảnh. */
  all: boolean
}

export function useScenePlayer(lines: readonly SceneLine[]) {
  const { supported, speak, stop: silence, unlock } = useSpeech()
  const [playing, setPlaying] = useState<Playing | null>(null)
  const [resumeAt, setResumeAt] = useState(0)
  const [slow, setSlow] = useState(false)
  const playingRef = useRef<Playing | null>(null)
  const slowRef = useRef(false)
  /** Tăng là lượt cũ hết hiệu lực. */
  const run = useRef(0)
  const timer = useRef<number | undefined>(undefined)

  const show = useCallback((next: Playing | null) => {
    playingRef.current = next
    setPlaying(next)
  }, [])

  const cancel = useCallback(() => {
    run.current += 1
    window.clearTimeout(timer.current)
  }, [])

  const start = useCallback(
    (from: number, all: boolean) => {
      cancel()
      const mine = run.current
      const say = (index: number) => {
        const line = lines[index]
        if (!line) return
        show({ index, all })
        speak(line.en, {
          cast: line.who,
          rate: slowRef.current ? SLOW_RATE : undefined,
          id: `line-${index}`,
          onEnd: () => {
            if (run.current !== mine) return
            if (all && index < lines.length - 1) {
              timer.current = window.setTimeout(() => say(index + 1), GAP_MS)
              return
            }
            show(null)
            if (all) setResumeAt(0)
          },
        })
      }
      say(from)
    },
    [cancel, lines, show, speak],
  )

  const stop = useCallback(() => {
    if (playingRef.current?.all) setResumeAt(playingRef.current.index)
    cancel()
    silence()
    show(null)
  }, [cancel, show, silence])

  const playAll = useCallback(() => start(resumeAt, true), [resumeAt, start])

  const playLine = useCallback(
    (index: number) => {
      setResumeAt(0)
      start(index, false)
    },
    [start],
  )

  const toggleSlow = useCallback(() => {
    slowRef.current = !slowRef.current
    setSlow(slowRef.current)
    // Đang phát thì đọc lại câu đang đứng ở tốc độ mới.
    const current = playingRef.current
    if (current) start(current.index, current.all)
  }, [start])

  useEffect(() => {
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') stop()
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [stop])

  // Rời trang: useSpeech tự cắt tiếng, ở đây chỉ hủy câu đang chờ.
  useEffect(() => cancel, [cancel])

  useWakeLock(playing?.all === true)

  return { supported, playing, resumeAt, slow, toggleSlow, playAll, playLine, stop, unlock }
}

export type ScenePlayer = ReturnType<typeof useScenePlayer>
