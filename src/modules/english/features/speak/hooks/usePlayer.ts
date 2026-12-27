/** Mọi tiếng người học bấm nghe đi qua đây, nên lúc nào cũng chỉ một thứ đang phát và dừng được bằng một lệnh. */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { Recorder } from '@/modules/english/features/speak/audio/recorder'
import { PLAY_GAP_MS } from '@/modules/english/features/speak/domain/playlist'
import type { Take } from '@/modules/english/features/speak/domain/samples'
import type { useSpeech } from '@/modules/english/hooks/useSpeech'

export type PlayUnit = { key: string } & (
  | { take: Take }
  | { take?: undefined; text: string; pitch?: number; rate?: number }
)

export function usePlayer(speech: ReturnType<typeof useSpeech>, recorder: Recorder) {
  const { supported, speak, stop: stopSpeech } = speech
  const run = useRef(0)
  const timer = useRef<number | undefined>(undefined)
  const stopTake = useRef<(() => void) | null>(null)
  const [playingKey, setPlayingKey] = useState<string | null>(null)
  /** Đang phát cả một chuỗi: cần giữ màn hình sáng và hiện nút dừng. */
  const [sequence, setSequence] = useState(false)

  const halt = useCallback(() => {
    run.current++
    window.clearTimeout(timer.current)
    stopTake.current?.()
    stopTake.current = null
    stopSpeech()
  }, [stopSpeech])

  const stop = useCallback(() => {
    halt()
    setPlayingKey(null)
    setSequence(false)
  }, [halt])

  const play = useCallback(
    (units: readonly PlayUnit[], gapMs: number = PLAY_GAP_MS) => {
      halt()
      setSequence(units.length > 1)
      const mine = run.current
      const step = (index: number) => {
        const unit = units[index]
        if (mine !== run.current) return
        if (!unit) {
          setPlayingKey(null)
          setSequence(false)
          return
        }
        setPlayingKey(unit.key)
        const next = () => {
          if (mine !== run.current) return
          // Hết giờ dự phòng thì máy có thể còn đang đọc: cắt trước khi sang mục sau.
          stopSpeech()
          if (index + 1 >= units.length) step(index + 1)
          else timer.current = window.setTimeout(() => step(index + 1), gapMs)
        }
        if (unit.take) stopTake.current = recorder.play(unit.take, next)
        else if (supported) speak(unit.text, { id: unit.key, pitch: unit.pitch, rate: unit.rate, onEnd: next })
        // Không có giọng đọc: dừng ở câu đó đủ lâu để đọc bằng mắt.
        else timer.current = window.setTimeout(next, Math.max(1200, unit.text.length * 45))
      }
      step(0)
    },
    [halt, recorder, speak, stopSpeech, supported],
  )

  useEffect(() => halt, [halt])

  return { play, stop, playingKey, sequence }
}
