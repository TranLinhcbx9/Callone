import { describe, expect, it } from 'vitest'
import {
  initialLines,
  markedIds,
  reduceLines,
  type LinesEvent,
  type LinesState,
} from '@/modules/english/features/speak/domain/lines'

const ids = ['a', 'b', 'c']
type Short = LinesEvent extends infer E ? (E extends { attempt: number } ? Omit<E, 'attempt'> : E) : never
const send = (state: LinesState, event: Short) =>
  reduceLines(
    state,
    (['firstFrame', 'recorded', 'silent', 'lost'].includes(event.type)
      ? { ...event, attempt: state.attempt }
      : event) as LinesEvent,
  )
const play = (state: LinesState, events: Short[]) => events.reduce(send, state)
const LINE: Short[] = [{ type: 'record' }, { type: 'firstFrame' }, { type: 'recorded' }]

describe('reduceLines', () => {
  it('ghi, so sánh, tự chấm hết các câu rồi tổng kết và luyện lại câu đã đánh dấu', () => {
    let state = initialLines(ids)
    for (const good of [true, false, true]) state = play(state, [...LINE, { type: 'rate', good }])
    expect(state.phase.kind).toBe('summary')
    expect(markedIds(state)).toEqual(['b'])
    const again = send(state, { type: 'again' })
    expect(again).toMatchObject({ queue: ['b'], index: 0, round: 1, phase: { kind: 'ready' } })
    // Mỗi vòng một số riêng, để câu mẫu được đọc lại ở mọi vòng.
    const third = play(again, [...LINE, { type: 'rate', good: false }, { type: 'again' }])
    expect(third).toMatchObject({ queue: ['b'], round: 2 })
  })

  it('im lặng, lỗi, bị ngắt, ẩn trang', () => {
    const recording = play(initialLines(ids), [{ type: 'record' }, { type: 'firstFrame' }])
    expect(send(recording, { type: 'silent' }).phase.kind).toBe('silent')
    expect(send(recording, { type: 'lost', reason: 'busy' }).phase).toEqual({ kind: 'problem', problem: 'busy' })
    expect(send(recording, { type: 'lost', reason: 'interrupted' }).phase.kind).toBe('paused')
    expect(play(recording, [{ type: 'hidden' }, { type: 'resume' }]).phase.kind).toBe('ready')
    expect(reduceLines(recording, { type: 'recorded', attempt: 99 })).toBe(recording)
  })

  it('không ghi âm: nói xong thì so với mẫu', () => {
    const state = play(initialLines(ids), [{ type: 'record' }, { type: 'noMic' }])
    expect(state.phase.kind).toBe('ready')
    expect(send(state, { type: 'record' })).toBe(state)
    expect(send(state, { type: 'said' }).phase.kind).toBe('compare')
  })
})

describe('reduceLines: các nhánh còn lại', () => {
  const rateAll = (goods: boolean[]) =>
    goods.reduce((state, good) => play(state, [...LINE, { type: 'rate', good }]), initialLines(ids))

  it('chỉ tự chấm khi đang so sánh; không đánh dấu câu nào thì không có vòng luyện lại', () => {
    const start = initialLines(ids)
    expect(send(start, { type: 'rate', good: true })).toBe(start)
    expect(send(start, { type: 'said' })).toBe(start)
    const summary = rateAll([true, true, true])
    expect(send(summary, { type: 'again' })).toBe(summary)
    expect(send(summary, { type: 'noMic' })).toBe(summary)
  })

  it('ghi lại từ màn so sánh giữ nguyên câu; ẩn trang lúc so sánh không đổi gì', () => {
    const compare = play(initialLines(ids), LINE)
    expect(send(compare, { type: 'hidden' })).toBe(compare)
    expect(send(compare, { type: 'record' })).toMatchObject({ index: 0, phase: { kind: 'opening' } })
  })

  it('vòng luyện lại giữ chế độ không ghi âm, sự kiện cũ không khớp', () => {
    const before = rateAll([false, true, true])
    const muted = { ...before, withMic: false }
    const again = send(muted, { type: 'again' })
    expect(again.withMic).toBe(false)
    expect(again.attempt).toBeGreaterThan(before.attempt)
  })
})
