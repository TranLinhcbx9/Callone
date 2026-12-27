/** Chấm và đi tiếp trong một lượt. Mỗi câu chỉ chấm một lần. */
import type { Answer, DictationQuestion, PairQuestion, Side } from '@/modules/english/features/listen/domain/types'
import { isBuilt } from '@/modules/english/domain/tiles'

export interface PlayState {
  index: number
  /** null: câu đang hỏi chưa được chấm. */
  answer: Answer | null
  /** Đúng hay sai của từng câu đã chấm, theo thứ tự. */
  marks: readonly boolean[]
}

export const START: PlayState = { index: 0, answer: null, marks: [] }

export const GIVE_UP: Answer = { correct: false, gaveUp: true }

export function gradePair(question: PairQuestion, side: Side): Answer {
  return { correct: side === question.played, gaveUp: false, side }
}

export function gradeDictation(question: DictationQuestion, keys: readonly string[]): Answer {
  const picked = keys.flatMap((key) => question.tiles.find((tile) => tile.key === key) ?? [])
  return { correct: isBuilt(picked, question.en), gaveUp: false }
}

export function record(state: PlayState, answer: Answer): PlayState {
  if (state.answer) return state
  return { ...state, answer, marks: [...state.marks, answer.correct] }
}

export function next(state: PlayState): PlayState {
  if (!state.answer) return state
  return { ...state, index: state.index + 1, answer: null }
}
