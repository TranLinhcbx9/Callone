/**
 * Trạng thái của một cuộc nói chuyện. Thuần: âm thanh nằm ngoài.
 * `attempt` tăng mỗi lần đổi trạng thái (trừ mở micro sang đang ghi): sự kiện mang mã cũ bị bỏ.
 */
import type { Turn } from '@/modules/english/content/types'
import type { MicProblem } from '@/modules/english/features/speak/audio/recorder'

/** `said`: chế độ không ghi âm. */
export type TurnResult = 'recorded' | 'said' | 'skipped'

export type Phase =
  | { kind: 'intro' }
  | { kind: 'asking' }
  /** check chỉ có khi dừng từng lượt. paused với turn = số lượt nghĩa là đang ở câu kết. */
  | { kind: 'partner' | 'opening' | 'recording' | 'check' | 'silent' | 'paused'; turn: number }
  | { kind: 'problem'; turn: number; problem: MicProblem }
  | { kind: 'closing' }
  | { kind: 'review' }

export interface ConversationState {
  phase: Phase
  withMic: boolean
  stepwise: boolean
  results: readonly (TurnResult | null)[]
  /** null: chưa tự chấm. */
  ratings: readonly (boolean | null)[]
  attempt: number
  /** Đã được cho phép micro. */
  asked: boolean
  /** Đang ghi lại một lượt từ màn nghe lại. */
  returnTo: 'review' | null
}

export type ConversationEvent =
  | { type: 'start'; stepwise: boolean }
  | { type: 'granted'; attempt: number }
  | { type: 'denied'; attempt: number; problem: MicProblem }
  | { type: 'cancelAsk' }
  | { type: 'partnerDone' | 'firstFrame' | 'recorded' | 'silent' | 'closingDone'; attempt: number }
  | { type: 'lost'; attempt: number; reason: MicProblem | 'interrupted' }
  | { type: 'rate'; turn: number; good: boolean }
  | { type: 'retake' | 'previous' | 'replayPartner' | 'skip' | 'retry' | 'hidden' | 'resume' | 'backToReview' | 'restart' }
  /** `stepwise` chỉ dùng khi bấm ngay ở màn mở đầu. */
  | { type: 'noMic'; stepwise?: boolean }
  | { type: 'reRecord'; turn: number }

export function initialState(turnCount: number, stepwise: boolean): ConversationState {
  return {
    phase: { kind: 'intro' },
    withMic: true,
    stepwise,
    results: Array<null>(turnCount).fill(null),
    ratings: Array<null>(turnCount).fill(null),
    attempt: 0,
    asked: false,
    returnTo: null,
  }
}

/** Xong bài khi số lượt bỏ qua không quá một nửa. */
export function countsAsDone(results: readonly (TurnResult | null)[]): boolean {
  return results.filter((result) => result === 'skipped').length * 2 <= results.length
}

const to = (state: ConversationState, phase: Phase): ConversationState => ({
  ...state,
  phase,
  attempt: state.attempt + 1,
  returnTo: phase.kind === 'review' ? null : state.returnTo,
})

/** Tới lượt người học: mở micro, hoặc ghi "bằng miệng" ngay khi không ghi âm. */
const openTurn = (state: ConversationState, turn: number) =>
  to(state, { kind: state.withMic ? 'opening' : 'recording', turn })

const enter = (state: ConversationState, turn: number, turns: readonly Turn[]) =>
  turns[turn]!.partner ? to(state, { kind: 'partner', turn }) : openTurn(state, turn)

function after(state: ConversationState, turn: number, turns: readonly Turn[], hasClosing: boolean) {
  if (state.returnTo) return to(state, { kind: 'review' })
  if (turn + 1 < turns.length) return enter(state, turn + 1, turns)
  return to(state, { kind: hasClosing ? 'closing' : 'review' })
}

const replaced = <T>(list: readonly T[], index: number, value: T): readonly T[] =>
  list.map((item, at) => (at === index ? value : item))

/** Bỏ qua hay chỉ nói miệng không xóa được bản đã ghi: bản đó vẫn còn. */
function withResult(state: ConversationState, turn: number, result: TurnResult): ConversationState {
  if (result !== 'recorded' && state.results[turn] === 'recorded') return state
  return {
    ...state,
    results: replaced(state.results, turn, result),
    ratings: result === 'recorded' ? replaced(state.ratings, turn, null) : state.ratings,
  }
}

/** Sự kiện không hợp trạng thái trả đúng `state`. */
export function reduce(
  state: ConversationState,
  event: ConversationEvent,
  turns: readonly Turn[],
  hasClosing = true,
): ConversationState {
  const { phase } = state
  if ('attempt' in event && event.attempt !== state.attempt) return state
  const turn = 'turn' in phase ? phase.turn : 0
  const is = (...kinds: Phase['kind'][]) => kinds.includes(phase.kind)

  switch (event.type) {
    case 'start':
      return is('intro') ? to({ ...state, stepwise: event.stepwise, withMic: true }, { kind: 'asking' }) : state
    case 'granted':
      return is('asking') ? enter({ ...state, asked: true }, 0, turns) : state
    case 'denied':
      return is('asking') ? to(state, { kind: 'problem', turn: 0, problem: event.problem }) : state
    case 'cancelAsk':
      return is('asking') ? to(state, { kind: 'intro' }) : state
    case 'partnerDone':
      return is('partner') ? openTurn(state, turn) : state
    case 'firstFrame':
      // Giữ nguyên attempt: vẫn là lần mở micro đó.
      return is('opening') ? { ...state, phase: { kind: 'recording', turn } } : state
    case 'recorded': {
      if (!is('recording')) return state
      const saved = withResult(state, turn, state.withMic ? 'recorded' : 'said')
      if (state.returnTo) return to(saved, { kind: 'review' })
      return state.stepwise ? to(saved, { kind: 'check', turn }) : after(saved, turn, turns, hasClosing)
    }
    case 'silent':
      return is('recording') ? to(state, { kind: 'silent', turn }) : state
    case 'rate': {
      if (is('review')) {
        if (state.ratings[event.turn] === event.good) return state
        return { ...state, ratings: replaced(state.ratings, event.turn, event.good) }
      }
      if (!is('check') || event.turn !== turn) return state
      return after({ ...state, ratings: replaced(state.ratings, turn, event.good) }, turn, turns, hasClosing)
    }
    case 'retake':
      return is('recording', 'silent', 'check') ? openTurn(state, turn) : state
    case 'previous':
      if (is('closing')) return openTurn(state, turns.length - 1)
      return is('partner') && turn > 0 ? openTurn(state, turn - 1) : state
    case 'replayPartner':
      return is('recording') && turns[turn]!.partner && !state.returnTo ? to(state, { kind: 'partner', turn }) : state
    case 'skip':
      if (!is('opening', 'recording', 'silent')) return state
      return after(withResult(state, turn, 'skipped'), turn, turns, hasClosing)
    case 'noMic': {
      if (is('review')) return state
      // Đang ghi lại từ màn nghe lại: quay về đó, lần sau vẫn thử ghi được.
      if (state.returnTo) return to(state, { kind: 'review' })
      const muted = { ...state, withMic: false }
      if (is('intro', 'asking')) return enter({ ...muted, stepwise: event.stepwise ?? state.stepwise }, 0, turns)
      if (is('problem') && !state.asked) return enter(muted, 0, turns)
      if (!state.withMic) return state
      if (is('problem', 'opening', 'recording', 'silent')) return to(muted, { kind: 'recording', turn })
      return muted
    }
    case 'lost':
      if (!is('opening', 'recording')) return state
      return event.reason === 'interrupted'
        ? to(state, { kind: 'paused', turn })
        : to(state, { kind: 'problem', turn, problem: event.reason })
    case 'retry':
      if (!is('problem')) return state
      return state.asked ? openTurn(state, turn) : to(state, { kind: 'asking' })
    case 'hidden':
      if (is('closing')) return to(state, { kind: 'paused', turn: turns.length })
      return is('partner', 'opening', 'recording') ? to(state, { kind: 'paused', turn }) : state
    case 'resume':
      if (!is('paused')) return state
      if (state.returnTo) return openTurn(state, turn)
      return turn === turns.length ? to(state, { kind: 'closing' }) : enter(state, turn, turns)
    case 'closingDone':
      return is('closing') ? to(state, { kind: 'review' }) : state
    case 'reRecord':
      return is('review') ? openTurn({ ...state, returnTo: 'review' }, event.turn) : state
    case 'backToReview':
      if (!state.returnTo || !is('opening', 'recording', 'silent', 'problem', 'paused')) return state
      return to(state, { kind: 'review' })
    case 'restart':
      // attempt đi tiếp, không về 0, để sự kiện cũ không khớp nhầm.
      return is('review') ? { ...initialState(turns.length, state.stepwise), attempt: state.attempt + 1 } : state
  }
}
