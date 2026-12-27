/** Diễn biến một bài hội thoại. Thuần: không React, không I/O. */
import type { Choice } from '@/modules/english/content/reply'
import type { Line, Situation } from '@/modules/english/content/types'
import type { TalkMap } from '@/modules/english/data/talk'

export interface TalkState {
  turn: number
  wrongPicked: readonly string[]
  solved: boolean
  /** Lần chọn đầu của từng lượt đúng hay sai. */
  firstTry: readonly boolean[]
}

export function startTalk(): TalkState {
  return { turn: 0, wrongPicked: [], solved: false, firstTry: [] }
}

export function pick(state: TalkState, choice: Choice): TalkState {
  if (state.solved || state.wrongPicked.includes(choice.en)) return state
  // Chỉ lần chọn đầu của lượt tính điểm.
  const firstTry = state.firstTry.length === state.turn ? [...state.firstTry, choice.correct] : state.firstTry
  return choice.correct
    ? { ...state, solved: true, firstTry }
    : { ...state, wrongPicked: [...state.wrongPicked, choice.en], firstTry }
}

export function nextTurn(state: TalkState): TalkState {
  if (!state.solved) return state
  return { ...state, turn: state.turn + 1, wrongPicked: [], solved: false }
}

export function score(state: TalkState): { correct: number; total: number } {
  return { correct: state.firstTry.filter(Boolean).length, total: state.firstTry.length }
}

/** Bài đầu tiên chưa xong theo thứ tự học. null là đã xong hết. */
export function nextSituation(all: readonly Situation[], done: TalkMap): Situation | null {
  return all.find((situation) => !Object.hasOwn(done, situation.id)) ?? null
}

export interface ChatItem {
  /** 'them-0', 'you-0', 'closing'. */
  id: string
  side: 'them' | 'you'
  line: Line
}

/** Các bong bóng tính tới lượt `turn`; `answered` là lượt đó đã có câu đáp của người học. */
export function chatItems(situation: Pick<Situation, 'turns' | 'closing'>, turn: number, answered: boolean): ChatItem[] {
  const items: ChatItem[] = []
  situation.turns.slice(0, turn + 1).forEach(({ partner, reply }, index) => {
    if (partner) items.push({ id: `them-${index}`, side: 'them', line: partner })
    if (index < turn || answered) items.push({ id: `you-${index}`, side: 'you', line: reply })
  })
  if (answered && turn === situation.turns.length - 1 && situation.closing) {
    items.push({ id: 'closing', side: 'them', line: situation.closing })
  }
  return items
}
