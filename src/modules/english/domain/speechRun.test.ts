import { describe, expect, it } from 'vitest'
import { createSpeechRunner, type SpeechOutcome, type SpeechPort } from '@/modules/english/domain/speechRun'

const request = { text: 'Hello there.', rate: 0.9, pitch: 1 }

function fakes() {
  const spoken: string[] = []
  const dones: (() => void)[] = []
  const timers = new Map<number, { run: () => void; ms: number }>()
  const microtasks: (() => void)[] = []
  let nextId = 1
  let cancels = 0
  const port: SpeechPort = {
    speak(next, done) {
      spoken.push(next.text)
      dones.push(done)
    },
    // Như trình duyệt thật: cancel làm câu đang đọc bắn sự kiện lỗi.
    cancel() {
      cancels++
      dones.forEach((done) => done())
    },
  }
  const clock = {
    set(run: () => void, ms: number) {
      timers.set(nextId, { run, ms })
      return nextId++
    },
    clear: (id: number) => void timers.delete(id),
    soon: (run: () => void) => void microtasks.push(run),
  }
  const outcomes: SpeechOutcome[] = []
  return {
    port,
    clock,
    spoken,
    dones,
    timers,
    outcomes,
    onSettled: (outcome: SpeechOutcome) => void outcomes.push(outcome),
    cancels: () => cancels,
    flush: () => microtasks.splice(0).forEach((run) => run()),
    expire: () => [...timers.values()].forEach((timer) => timer.run()),
  }
}

const me = {}
const other = {}

describe('createSpeechRunner', () => {
  it('chuyển nguyên yêu cầu cho máy đọc, kể cả vai', () => {
    const f = fakes()
    const seen: unknown[] = []
    const runner = createSpeechRunner({ ...f.port, speak: (next) => void seen.push(next) }, f.clock)
    runner.start(me, { ...request, cast: 'm' }, f.onSettled)
    expect(seen).toEqual([{ ...request, cast: 'm' }])
  })

  it('đọc xong hoặc máy báo lỗi: end, đúng một lần, bỏ hẹn giờ', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    runner.start(me, request, f.onSettled)
    expect(f.spoken).toEqual(['Hello there.'])
    // Cả end lẫn error đều đi vào done.
    f.dones[0]!()
    f.dones[0]!()
    expect(f.timers.size).toBe(0)
    f.expire()
    expect(f.outcomes).toEqual(['end'])
  })

  it('máy im luôn thì hết giờ là end, không cắt tiếng đang đọc', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    runner.start(me, request, f.onSettled)
    expect([...f.timers.values()].map((timer) => timer.ms)).toEqual([1500 + (90 * 12) / 0.9])
    const before = f.cancels()
    f.expire()
    expect(f.cancels()).toBe(before)
    f.dones[0]!()
    expect(f.outcomes).toEqual(['end'])
  })

  it('câu mới thay câu cũ: replaced, lỗi do cancel không lọt ra', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    const second: SpeechOutcome[] = []
    runner.start(me, request, f.onSettled)
    runner.start(other, { ...request, text: 'Bye.' }, (outcome) => second.push(outcome))
    expect(f.outcomes).toEqual(['replaced'])
    expect(second).toEqual([])
    expect(f.timers.size).toBe(1)
    f.dones[1]!()
    expect(second).toEqual(['end'])
    expect(f.outcomes).toEqual(['replaced'])
  })

  it('nơi nghe đọc câu khác ngay khi bị thay thì mỗi lượt vẫn kết thúc một lần', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    const log: string[] = []
    runner.start(me, request, (outcome) => {
      log.push(`1 ${outcome}`)
      runner.start(me, request, (o) => log.push(`3 ${o}`))
    })
    runner.start(me, request, (outcome) => log.push(`2 ${outcome}`))
    f.dones.forEach((done) => done())
    expect(log).toEqual(['1 replaced', '2 replaced', '3 end'])
  })

  it('dừng: stopped một lần, cắt tiếng', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    runner.start(me, request, f.onSettled)
    const before = f.cancels()
    runner.stop(me)
    runner.stop(me)
    f.expire()
    expect(f.cancels()).toBe(before + 1)
    expect(f.outcomes).toEqual(['stopped'])
  })

  it('chủ khác dừng thì không ảnh hưởng', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    runner.start(me, request, f.onSettled)
    const before = f.cancels()
    runner.stop(other)
    expect(f.cancels()).toBe(before)
    expect(f.outcomes).toEqual([])
    f.dones[0]!()
    expect(f.outcomes).toEqual(['end'])
  })

  it('sau khi hết giờ, chủ vẫn dừng được tiếng còn đang đọc', () => {
    const f = fakes()
    const runner = createSpeechRunner(f.port, f.clock)
    runner.start(me, request, f.onSettled)
    f.expire()
    const before = f.cancels()
    runner.stop(me)
    expect(f.cancels()).toBe(before + 1)
    expect(f.outcomes).toEqual(['end'])
  })

  it('không có máy đọc: end ở microtask kế tiếp', () => {
    const f = fakes()
    const runner = createSpeechRunner(null, f.clock)
    runner.start(me, request, f.onSettled)
    expect(f.outcomes).toEqual([])
    f.flush()
    expect(f.outcomes).toEqual(['end'])
  })

  it('không có máy đọc mà dừng trước thì chỉ stopped', () => {
    const f = fakes()
    const runner = createSpeechRunner(null, f.clock)
    runner.start(me, request, f.onSettled)
    runner.stop(me)
    f.flush()
    expect(f.outcomes).toEqual(['stopped'])
  })
})
