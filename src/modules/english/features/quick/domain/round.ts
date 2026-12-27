/**
 * Một lượt Phản xạ: nghe, đáp, xem đáp án, câu tiếp. Thuần. Hành động sai câu hoặc sai bước trả đúng state cũ, nhờ vậy
 * hết giờ và cú chạm đến cùng lúc chỉ cái đến trước được tính.
 */
import {
  pauseCountdown,
  resumeCountdown,
  startCountdown,
  timeLeft,
  type Countdown,
  type Hold,
} from '@/modules/english/features/quick/domain/countdown'

export const ROUND_SIZE = 10
export const MAX_FROM_MISSED = 4
export const MIN_PICKS_FOR_DAY = 5
export const STREAK_FROM = 3
export const ANSWER_MS = 10_000
/** Còn chừng này thì đổi sang màu nhắc. */
export const WARN_MS = 3_000

export type Outcome = 'right' | 'wrong' | 'timeout'

export interface Result {
  id: string
  outcome: Outcome
  picked: string | null
}

export type Phase = 'listen' | 'answer' | 'feedback' | 'done'

export interface RoundState {
  ids: readonly string[]
  seed: number
  timed: boolean
  index: number
  phase: Phase
  results: readonly Result[]
  clock: Countdown | null
}

export type Action =
  | { type: 'start'; ids: readonly string[]; seed: number; timed: boolean; listen: boolean; now: number }
  | { type: 'heard'; index: number; hidden: boolean; now: number }
  | { type: 'pick'; index: number; en: string; correct: boolean; now: number }
  | { type: 'expire'; index: number; now: number }
  | { type: 'hold' | 'release'; index: number; hold: Hold; now: number }
  | { type: 'next'; index: number; listen: boolean; now: number }

const answerClock = (timed: boolean, now: number) => (timed ? startCountdown(ANSWER_MS, now) : null)

function question(state: RoundState, index: number, listen: boolean, now: number): RoundState {
  return { ...state, index, phase: listen ? 'listen' : 'answer', clock: listen ? null : answerClock(state.timed, now) }
}

function answered(state: RoundState, outcome: Outcome, picked: string | null, now: number): RoundState {
  const { clock } = state
  return {
    ...state,
    phase: 'feedback',
    results: [...state.results, { id: state.ids[state.index]!, outcome, picked }],
    // Đứng đồng hồ ngay tại đây để vạch giờ không chạy tiếp khi đang xem đáp án.
    clock: clock && { left: timeLeft(clock, now), since: null, holds: [] },
  }
}

export function reduceRound(state: RoundState | null, action: Action): RoundState | null {
  if (action.type === 'start') {
    if ((state && state.phase !== 'done') || action.ids.length === 0) return state
    const { ids, seed, timed, listen, now } = action
    return question({ ids, seed, timed, index: 0, phase: 'listen', results: [], clock: null }, 0, listen, now)
  }
  if (!state || action.index !== state.index) return state

  switch (action.type) {
    case 'heard': {
      if (state.phase !== 'listen') return state
      const clock = answerClock(state.timed, action.now)
      return {
        ...state,
        phase: 'answer',
        clock: clock && action.hidden ? pauseCountdown(clock, 'hidden', action.now) : clock,
      }
    }
    case 'pick':
      if (state.phase !== 'answer') return state
      return answered(state, action.correct ? 'right' : 'wrong', action.en, action.now)
    case 'expire':
      if (state.phase !== 'answer' || !state.clock || timeLeft(state.clock, action.now) > 0) return state
      return answered(state, 'timeout', null, action.now)
    case 'hold':
    case 'release': {
      if (state.phase !== 'answer' || !state.clock) return state
      // Đã hết giờ thì không dừng được nữa.
      if (action.type === 'hold' && timeLeft(state.clock, action.now) === 0) return state
      const change = action.type === 'hold' ? pauseCountdown : resumeCountdown
      const clock = change(state.clock, action.hold, action.now)
      return clock === state.clock ? state : { ...state, clock }
    }
    case 'next':
      if (state.phase !== 'feedback') return state
      if (state.index + 1 >= state.ids.length) return { ...state, phase: 'done', clock: null }
      return question(state, state.index + 1, action.listen, action.now)
  }
}

function shuffled(items: readonly string[], rng: () => number): string[] {
  const next = [...items]
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[next[i], next[j]] = [next[j]!, next[i]!]
  }
  return next
}

/** 10 câu của một lượt: tối đa 4 câu sai cũ nhất, còn lại lấy ngẫu nhiên từ các câu khác. */
export function planRound(ids: readonly string[], missed: readonly string[], rng: () => number): string[] {
  const known = new Set(ids)
  const wrongBefore = [...new Set(missed)].filter((id) => known.has(id))
  const skip = new Set(wrongBefore)
  const first = wrongBefore.slice(0, MAX_FROM_MISSED)
  const fresh = shuffled(
    ids.filter((id) => !skip.has(id)),
    rng,
  )
  // Gần như câu nào cũng từng sai thì nới giới hạn 4 để lượt vẫn đủ 10.
  const chosen = [...first, ...fresh, ...wrongBefore.slice(MAX_FROM_MISSED)].slice(0, ROUND_SIZE)
  return shuffled(chosen, rng)
}

export const correctCount = (results: readonly Result[]): number =>
  results.filter((result) => result.outcome === 'right').length

/** Số câu người học tự chọn, không tính câu hết giờ. */
export const pickedCount = (results: readonly Result[]): number =>
  results.filter((result) => result.outcome !== 'timeout').length

/** Số câu đúng liền nhau tính từ câu mới nhất. */
export function streakOf(results: readonly Result[]): number {
  let streak = 0
  while (results[results.length - 1 - streak]?.outcome === 'right') streak++
  return streak
}

export const countsAsDay = (results: readonly Result[]): boolean =>
  results.length === ROUND_SIZE && pickedCount(results) >= MIN_PICKS_FOR_DAY
