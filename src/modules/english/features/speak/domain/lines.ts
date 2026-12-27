/** Trạng thái của chế độ nói theo từng câu. Thuần. */
import type { MicProblem } from '@/modules/english/features/speak/audio/recorder'

export type LinesPhase =
  | { kind: 'ready' | 'opening' | 'recording' | 'compare' | 'silent' | 'paused' | 'summary' }
  | { kind: 'problem'; problem: MicProblem }

export interface LinesState {
  phase: LinesPhase
  withMic: boolean
  /** Id mẫu câu của vòng này. */
  queue: readonly string[]
  index: number
  ratings: readonly (boolean | null)[]
  attempt: number
  /** 0 là vòng đủ 5 câu. Từ 1 là luyện lại các câu đã đánh dấu: không ghi ngày học lần nữa. */
  round: number
}

export type LinesEvent =
  | { type: 'record' | 'said' | 'noMic' | 'hidden' | 'resume' | 'again' }
  | { type: 'firstFrame' | 'recorded' | 'silent'; attempt: number }
  | { type: 'lost'; attempt: number; reason: MicProblem | 'interrupted' }
  | { type: 'rate'; good: boolean }

export function initialLines(ids: readonly string[]): LinesState {
  return {
    phase: { kind: 'ready' },
    withMic: true,
    queue: ids,
    index: 0,
    ratings: ids.map(() => null),
    attempt: 0,
    round: 0,
  }
}

/** Các câu người học muốn luyện thêm trong vòng này. */
export const markedIds = (state: LinesState): string[] => state.queue.filter((_, at) => state.ratings[at] === false)

const to = (state: LinesState, phase: LinesPhase): LinesState => ({ ...state, phase, attempt: state.attempt + 1 })

export function reduceLines(state: LinesState, event: LinesEvent): LinesState {
  if ('attempt' in event && event.attempt !== state.attempt) return state
  const is = (...kinds: LinesPhase['kind'][]) => kinds.includes(state.phase.kind)

  switch (event.type) {
    case 'record':
      return state.withMic && is('ready', 'compare', 'silent', 'problem') ? to(state, { kind: 'opening' }) : state
    case 'firstFrame':
      return is('opening') ? { ...state, phase: { kind: 'recording' } } : state
    case 'recorded':
      return is('recording') ? to(state, { kind: 'compare' }) : state
    case 'said':
      return !state.withMic && is('ready') ? to(state, { kind: 'compare' }) : state
    case 'silent':
      return is('recording') ? to(state, { kind: 'silent' }) : state
    case 'lost':
      if (!is('opening', 'recording')) return state
      return to(
        state,
        event.reason === 'interrupted' ? { kind: 'paused' } : { kind: 'problem', problem: event.reason },
      )
    case 'noMic': {
      if (!state.withMic || is('summary')) return state
      const muted = { ...state, withMic: false }
      return is('opening', 'recording', 'silent', 'problem') ? to(muted, { kind: 'ready' }) : muted
    }
    case 'hidden':
      return is('opening', 'recording') ? to(state, { kind: 'paused' }) : state
    case 'resume':
      return is('paused') ? to(state, { kind: 'ready' }) : state
    case 'rate': {
      if (!is('compare')) return state
      const ratings = state.ratings.map((rating, at) => (at === state.index ? event.good : rating))
      if (state.index + 1 >= state.queue.length) return to({ ...state, ratings }, { kind: 'summary' })
      return to({ ...state, ratings, index: state.index + 1 }, { kind: 'ready' })
    }
    case 'again': {
      const queue = markedIds(state)
      if (!is('summary') || queue.length === 0) return state
      return {
        ...initialLines(queue),
        withMic: state.withMic,
        attempt: state.attempt + 1,
        round: state.round + 1,
      }
    }
  }
}
