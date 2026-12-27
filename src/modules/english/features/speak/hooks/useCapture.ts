/** Một lượt thu: mở micro sau một nhịp, nghe mức âm, tự kết thúc. Dùng chung cho cả hai chế độ. */
import { useCallback, useEffect, useRef, useState } from 'react'
import {
  isCancelled,
  micProblemOf,
  type MicHandle,
  type MicProblem,
  type Recorder,
} from '@/modules/english/features/speak/audio/recorder'
import { createTurnDetector, levelOf, type TurnDetector } from '@/modules/english/features/speak/domain/detector'
import type { Take } from '@/modules/english/features/speak/domain/samples'

export const METER_BARS = 12

export interface CaptureOptions {
  recorder: Recorder
  autoEnd: boolean
  capMs?: number
  onFirstFrame: () => void
  /** take null: không thu được tiếng nói. */
  onDone: (take: Take | null, capped: boolean) => void
  onLost: (reason: MicProblem | 'interrupted') => void
}

interface Job {
  dead: boolean
  timer?: number
  handle: MicHandle | null
  detector: TurnDetector
  heard: boolean
  levels: number[]
  ms: number
}

/** -60 dBFS là 0, -15 dBFS là 1. */
const barLevel = (db: number) => Math.min(1, Math.max(0, (db + 60) / 45))

export function useCapture(options: CaptureOptions) {
  const latest = useRef(options)
  useEffect(() => {
    latest.current = options
  })
  const job = useRef<Job | null>(null)
  /** Phần tử nhận biến CSS của mức âm: đặt thẳng vào DOM, không qua state của React. */
  const meterRef = useRef<HTMLDivElement>(null)
  const [nudge, setNudge] = useState(false)
  const [noisy, setNoisy] = useState(false)
  const [started, setStarted] = useState(false)
  const [seconds, setSeconds] = useState(0)

  const abort = useCallback(() => {
    const current = job.current
    if (!current) return
    job.current = null
    current.dead = true
    window.clearTimeout(current.timer)
    latest.current.recorder.cancelOpen()
    current.handle?.discard()
  }, [])

  const end = useCallback((capped: boolean) => {
    const current = job.current
    if (!current?.handle) return
    job.current = null
    current.dead = true
    const take = current.handle.finish()
    // Người học bấm "Xong" thì tin họ: chỉ bỏ khi cả bản ghi gần như câm.
    latest.current.onDone(current.detector.audible ? take : null, capped)
  }, [])

  const finish = useCallback(() => end(false), [end])

  const start = useCallback(
    (delayMs: number) => {
      abort()
      const { recorder, autoEnd, capMs } = latest.current
      const current: Job = {
        dead: false,
        handle: null,
        detector: createTurnDetector(autoEnd, capMs),
        heard: false,
        levels: Array<number>(METER_BARS).fill(0),
        ms: 0,
      }
      job.current = current
      setNudge(false)
      setNoisy(false)
      setStarted(false)
      setSeconds(0)

      const samples = (chunk: Float32Array, sampleRate: number) => {
        if (current.dead) return
        if (!current.heard) {
          current.heard = true
          latest.current.onFirstFrame()
        }
        const ms = (chunk.length / sampleRate) * 1000
        const db = levelOf(chunk)
        const events = current.detector.push(db, ms)
        current.ms += ms
        setSeconds(Math.floor(current.ms / 1000))
        current.levels = [...current.levels.slice(1), barLevel(db)]
        const meter = meterRef.current
        if (meter) {
          meter.style.setProperty('--level', String(barLevel(db)))
          meter.style.setProperty('--quiet', String(current.detector.quiet))
          current.levels.forEach((level, index) => meter.style.setProperty(`--l${index}`, String(level)))
        }
        for (const event of events) {
          if (current.dead) return
          if (event === 'started') setStarted(true)
          else if (event === 'nudge') setNudge(true)
          else if (event === 'noisy') setNoisy(true)
          else if (event === 'end') end(false)
          else if (event === 'cap') end(true)
          else {
            abort()
            latest.current.onDone(null, false)
          }
        }
      }

      const open = () => {
        recorder
          .open({
            samples,
            lost: (reason) => {
              if (!current.dead) latest.current.onLost(reason)
            },
          })
          .then(
            (handle) => {
              if (current.dead) handle.discard()
              else current.handle = handle
            },
            (error: unknown) => {
              if (!current.dead && !isCancelled(error)) latest.current.onLost(micProblemOf(error))
            },
          )
      }
      if (delayMs > 0) current.timer = window.setTimeout(open, delayMs)
      else open()
    },
    [abort, end],
  )

  return { start, finish, abort, meterRef, nudge, noisy, started, seconds }
}
