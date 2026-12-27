import { describe, expect, it } from 'vitest'
import {
  createTurnDetector,
  DETECTOR,
  LINE_CAP_MS,
  levelOf,
  type DetectorEvent,
} from '@/modules/english/features/speak/domain/detector'

const FRAME_MS = 43
const STOPPING: DetectorEvent[] = ['end', 'silent', 'cap']

/** Chạy giả lập với độ rung có hạt giống, dừng ở sự kiện đóng micro đầu tiên. */
function run(level: (seconds: number) => number, options: { auto?: boolean; capMs?: number; jitter?: number } = {}) {
  let seed = 1
  const random = () => {
    seed = (seed * 16807) % 2147483647
    return seed / 2147483647 - 0.5
  }
  const detector = createTurnDetector(options.auto ?? true, options.capMs)
  const events = new Map<DetectorEvent, number>()
  let quiet = 0
  for (let time = 0; time < 31_000; time += FRAME_MS) {
    for (const event of detector.push(level(time / 1000) + random() * (options.jitter ?? 4), FRAME_MS)) {
      events.set(event, time / 1000)
    }
    quiet = Math.max(quiet, detector.quiet)
    if (STOPPING.some((event) => events.has(event))) break
  }
  return { events, detector, quiet }
}

/** Các đoạn có tiếng nói (giây), lên xuống theo âm tiết, trên nền ồn. */
const speech =
  (segments: [number, number][], background: number, level = -22) =>
  (time: number) =>
    segments.some(([from, to]) => time >= from && time < to)
      ? (time * 5) % 1 < 0.2
        ? level - 12
        : level
      : background

describe('createTurnDetector', () => {
  it.each([-42, -35, -30])('ồn đều %i mà người học im: không started, không end, rồi silent', (noise) => {
    const { events, detector } = run(() => noise)
    expect(detector.started).toBe(false)
    expect([...events.keys()]).toEqual(['nudge', 'silent'])
    expect(events.get('silent')).toBeGreaterThanOrEqual(14.9)
  })

  it('từ dài 250ms được nhận', () => {
    const { events } = run(speech([[1.5, 1.75]], -55))
    expect(events.has('started')).toBe(true)
    expect(events.has('end')).toBe(true)
  })

  it('ngập ngừng 2,5 giây sau một mở đầu ngắn không bị cắt', () => {
    const { events } = run(speech([[1, 1.6], [4.1, 6.5]], -55))
    expect(events.get('end')).toBeGreaterThan(8.5)
  })

  it('đã nói dài thì im 2,2 giây là xong', () => {
    const { events, quiet } = run(speech([[1, 3]], -55))
    expect(events.get('end')).toBeGreaterThan(5.1)
    expect(events.get('end')).toBeLessThan(5.45)
    expect(quiet).toBe(1)
  })

  it('tiếng gõ 80ms không tính là nói', () => {
    const { events, detector } = run(speech([[2, 2.08]], -60))
    expect(detector.started).toBe(false)
    expect(events.has('end')).toBe(false)
  })

  it('tiếng vọng trong 300ms đầu bị bỏ', () => {
    const { detector } = run(speech([[0, 0.25]], -55))
    expect(detector.started).toBe(false)
    expect(detector.audible).toBe(false)
  })

  it('ồn bắt đầu giữa lượt thì báo noisy', () => {
    const { events } = run((time) => (time > 5 ? -38 : -60))
    expect(events.has('noisy')).toBe(true)
  })

  it('nói trên nền ồn -38 vẫn kết thúc', () => {
    expect(run(speech([[1, 3]], -38)).events.has('end')).toBe(true)
  })

  it('toàn số 0 thì silent, không audible', () => {
    const { events, detector } = run(() => DETECTOR.silenceDb, { jitter: 0 })
    expect(events.has('silent')).toBe(true)
    expect(detector.audible).toBe(false)
  })

  it('trần thời gian của hai chế độ', () => {
    const talking = speech([[0.5, 40]], -55)
    expect(run(talking).events.get('cap')).toBeCloseTo(30, 0)
    expect(run(talking, { capMs: LINE_CAP_MS }).events.get('cap')).toBeCloseTo(12, 0)
  })

  it('tắt tự nhận ra: không end, không silent, quiet bằng 0', () => {
    const { events, quiet } = run(speech([[1, 3]], -55), { auto: false })
    expect(events.has('end')).toBe(false)
    expect(events.has('cap')).toBe(true)
    expect(quiet).toBe(0)
    expect(run(() => -60, { auto: false }).events.has('silent')).toBe(false)
  })

  it('audible: vượt -50 sau 300ms đầu', () => {
    expect(run(speech([[1, 1.2]], -70, -46)).detector.audible).toBe(true)
    expect(run(() => -60).detector.audible).toBe(false)
  })
})

describe('levelOf', () => {
  it('RMS tính bằng dBFS, sàn -90', () => {
    expect(levelOf(new Float32Array(100).fill(1))).toBeCloseTo(0)
    expect(levelOf(new Float32Array(100).fill(0.1))).toBeCloseTo(-20)
    expect(levelOf(new Float32Array(100))).toBe(-90)
    expect(levelOf(new Float32Array(0))).toBe(-90)
  })
})
