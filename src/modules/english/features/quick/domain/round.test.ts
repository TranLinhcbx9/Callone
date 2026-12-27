import { describe, expect, it } from 'vitest'
import { seededRandom } from '@/modules/english/domain/random'
import { timeLeft } from '@/modules/english/features/quick/domain/countdown'
import {
  correctCount,
  countsAsDay,
  pickedCount,
  planRound,
  reduceRound,
  streakOf,
  type Action,
  type Outcome,
  type Result,
  type RoundState,
} from '@/modules/english/features/quick/domain/round'

const IDS = Array.from({ length: 10 }, (_, index) => `q/${index}`)

const start = (listen = true, timed = true): Action => ({ type: 'start', ids: IDS, seed: 1, timed, listen, now: 0 })
const heard = (now: number, index = 0, hidden = false): Action => ({ type: 'heard', index, hidden, now })
const pick = (now: number, index = 0, correct = true): Action => ({ type: 'pick', index, en: 'Yes.', correct, now })
const expire = (now: number, index = 0): Action => ({ type: 'expire', index, now })

function run(...actions: Action[]): RoundState {
  return actions.reduce<RoundState | null>(reduceRound, null)!
}

describe('reduceRound', () => {
  it('đang nghe thì chưa tính giờ, đọc xong mới tính', () => {
    expect(run(start())).toMatchObject({ phase: 'listen', clock: null })
    expect(run(start(), heard(3_000))).toMatchObject({ phase: 'answer', clock: { left: 10_000, since: 3_000 } })
  })

  it('không đọc thì vào đáp và tính giờ ngay', () => {
    expect(run(start(false))).toMatchObject({ phase: 'answer', clock: { since: 0 } })
  })

  it('tắt tính giờ thì không có đồng hồ, không hết giờ', () => {
    const state = run(start(true, false), heard(0))
    expect(state.clock).toBeNull()
    expect(reduceRound(state, expire(99_000))).toBe(state)
  })

  it('ẩn app và nghe lại đều dừng giờ; nghe lại xong lúc còn ẩn thì vẫn đứng', () => {
    const held = run(
      start(false),
      { type: 'hold', index: 0, hold: 'replay', now: 2_000 },
      { type: 'hold', index: 0, hold: 'hidden', now: 3_000 },
      { type: 'release', index: 0, hold: 'replay', now: 5_000 },
    )
    expect(held.clock?.since).toBeNull()
    expect(reduceRound(held, expire(99_000))).toBe(held)
    const back = reduceRound(held, { type: 'release', index: 0, hold: 'hidden', now: 30_000 })!
    expect(timeLeft(back.clock!, 30_000)).toBe(8_000)
  })

  it('đọc xong lúc app đang ẩn thì đồng hồ đứng từ đầu', () => {
    const state = run(start(), heard(1_000, 0, true))
    expect(state.clock).toEqual({ left: 10_000, since: null, holds: ['hidden'] })
  })

  it('chạm và hết giờ cùng lúc chỉ tính cái đến trước', () => {
    const picked = run(start(false), pick(10_000), expire(10_000))
    expect(picked.results).toEqual([{ id: 'q/0', outcome: 'right', picked: 'Yes.' }])
    const late = run(start(false), expire(10_000), pick(10_000))
    expect(late.results).toEqual([{ id: 'q/0', outcome: 'timeout', picked: null }])
  })

  it('bỏ hết giờ đến sớm và lần chọn thứ hai; xem đáp án thì giờ đứng', () => {
    const answering = run(start(false))
    expect(reduceRound(answering, expire(9_999))).toBe(answering)
    const done = reduceRound(answering, pick(4_000))!
    expect(reduceRound(done, pick(5_000, 0, false))).toBe(done)
    expect(done.clock).toEqual({ left: 6_000, since: null, holds: [] })
    expect(reduceRound(done, { type: 'hold', index: 0, hold: 'hidden', now: 9_000 })).toBe(done)
  })

  it('hết giờ rồi thì không dừng được', () => {
    const state = run(start(false))
    expect(reduceRound(state, { type: 'hold', index: 0, hold: 'replay', now: 10_000 })).toBe(state)
  })

  it('chỉ sang câu từ bước xem đáp án, bỏ số câu cũ, sau câu 10 là xong, chơi lại thì sạch', () => {
    const next = (index: number): Action => ({ type: 'next', index, listen: false, now: 0 })
    let state = run(start(false))
    expect(reduceRound(state, next(0))).toBe(state)
    for (let index = 0; index < 10; index++) {
      state = reduceRound(state, pick(1, index))!
      expect(reduceRound(state, next(index + 1))).toBe(state)
      expect(reduceRound(state, start())).toBe(state)
      state = reduceRound(state, next(index))!
    }
    expect(state).toMatchObject({ phase: 'done', clock: null })
    expect(state.results).toHaveLength(10)
    expect(reduceRound(state, start())).toMatchObject({ index: 0, phase: 'listen', results: [] })
  })
})

const results = (...outcomes: Outcome[]): Result[] =>
  outcomes.map((outcome, index) => ({ id: String(index), outcome, picked: null }))

describe('đếm kết quả', () => {
  it('chuỗi đúng liền về 0 khi sai hoặc hết giờ', () => {
    expect(streakOf(results('wrong', 'right', 'right', 'right'))).toBe(3)
    expect(streakOf(results('right', 'wrong'))).toBe(0)
    expect(streakOf(results('right', 'timeout'))).toBe(0)
    expect(streakOf([])).toBe(0)
  })

  it('đủ 10 câu và tự chọn ít nhất 5 mới tính ngày', () => {
    const timeouts = (count: number) => Array<Outcome>(count).fill('timeout')
    const picks = (count: number) => Array<Outcome>(count).fill('wrong')
    expect(countsAsDay(results(...picks(4), ...timeouts(6)))).toBe(false)
    expect(countsAsDay(results(...picks(5), ...timeouts(5)))).toBe(true)
    expect(countsAsDay(results(...picks(9)))).toBe(false)
    expect(pickedCount(results('right', 'wrong', 'timeout'))).toBe(2)
    expect(correctCount(results('right', 'wrong', 'timeout'))).toBe(1)
  })
})

describe('planRound', () => {
  const all = Array.from({ length: 60 }, (_, index) => `q/${index}`)
  const seeds = Array.from({ length: 50 }, (_, index) => index)
  const plan = (missed: readonly string[], seed: number) => planRound(all, missed, seededRandom(seed))

  it('10 câu khác nhau', () => {
    for (const seed of seeds) expect(new Set(plan([], seed)).size).toBe(10)
  })

  it('lấy đúng 4 câu sai cũ nhất, bỏ id lạ', () => {
    const missed = ['gone', 'q/7', 'q/3', 'q/50', 'q/11', 'q/2', 'q/40']
    for (const seed of seeds) {
      const round = plan(missed, seed)
      expect(round).toHaveLength(10)
      expect(round.filter((id) => missed.includes(id)).sort()).toEqual(['q/11', 'q/3', 'q/50', 'q/7'])
    }
  })

  it('gần hết hoặc hết đều từng sai thì vẫn đủ 10', () => {
    for (const count of [58, 60]) {
      for (const seed of seeds) expect(new Set(plan(all.slice(0, count), seed)).size).toBe(10)
    }
  })
})

describe('hành động lạc nhịp', () => {
  it('lượt không có câu nào thì không bắt đầu', () => {
    expect(reduceRound(null, { type: 'start', ids: [], seed: 1, timed: true, listen: true, now: 0 })).toBeNull()
  })

  it('đọc xong hay hết giờ của câu trước không đụng câu sau', () => {
    const second = run(start(false), pick(1), { type: 'next', index: 0, listen: true, now: 2 })
    expect(second).toMatchObject({ index: 1, phase: 'listen', clock: null })
    expect(reduceRound(second, heard(3, 0))).toBe(second)
    expect(reduceRound(second, expire(99_000, 0))).toBe(second)
  })

  it('đang nghe thì chưa chọn được, "Hiện chữ" rồi đọc xong chỉ mở một lần', () => {
    const listening = run(start())
    expect(reduceRound(listening, pick(1))).toBe(listening)
    const shown = reduceRound(listening, heard(1_000))!
    expect(reduceRound(shown, heard(8_000))).toBe(shown)
  })

  it('tắt tính giờ vẫn chọn được và không có đồng hồ khi xem đáp án', () => {
    expect(run(start(false, false), pick(50_000, 0, false))).toMatchObject({
      phase: 'feedback',
      clock: null,
      results: [{ outcome: 'wrong', picked: 'Yes.' }],
    })
  })
})
