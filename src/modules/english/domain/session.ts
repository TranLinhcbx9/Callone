/**
 * Một bài học là hàng thẻ: ôn từ đến hạn, giới thiệu từ mới, rồi hỏi từ mới.
 * Trả lời sai thì câu đó xếp lại cuối hàng. Mọi hàm trả bản mới, không sửa bản cũ.
 */
import { quizKind, shuffle, type QuizKind } from '@/modules/english/domain/question'
import { practice, review, startLearning } from '@/modules/english/domain/schedule'
import { dueWords, freshWords, newTakenToday } from '@/modules/english/domain/today'
import type { Progress, ProgressMap, Settings, Word } from '@/modules/english/domain/types'

/** today: bài hôm nay. more: học thêm từ mới. practice: ôn lại từ đã học, không theo lịch. */
export type Mode = 'today' | 'more' | 'practice'

export type Step =
  | { type: 'intro'; wordId: string }
  | { type: 'quiz'; wordId: string; kind: QuizKind; retry: boolean }

export interface Session {
  mode: Mode
  queue: readonly Step[]
  position: number
  /** Từ mới dự phòng, thế vào khi người học bấm "Biết rồi". */
  reserve: readonly string[]
  /** Từ mới của bài này. */
  fresh: readonly string[]
  /** Kết quả lần trả lời đầu của từng từ. */
  firstTry: Readonly<Record<string, boolean>>
}

/** Nghỉ lâu ngày thì từ đến hạn dồn lại: mỗi bài chỉ ôn chừng này cho đỡ nản. */
export const REVIEW_LIMIT = 30
export const EXTRA_NEW = 5
export const PRACTICE_LIMIT = 15

export interface SessionInput {
  words: readonly Word[]
  progress: ProgressMap
  settings: Settings
  today: string
  mode: Mode
  canSpeak: boolean
  rng: () => number
}

const introStep = (wordId: string): Step => ({ type: 'intro', wordId })
const quizStep = (wordId: string, kind: QuizKind): Step => ({ type: 'quiz', wordId, kind, retry: false })

function boxOf(progress: ProgressMap, id: string): number {
  const entry = progress[id]
  return entry?.status === 'learning' ? entry.box : 1
}

export function createSession({ words, progress, settings, today, mode, canSpeak, rng }: SessionInput): Session {
  const empty = { mode, position: 0, firstTry: {} }
  const review = (word: Word) => quizStep(word.id, quizKind(boxOf(progress, word.id), canSpeak))

  if (mode === 'practice') {
    const learned = shuffle(words.filter((word) => progress[word.id]?.status === 'learning'), rng)
    learned.sort((a, b) => boxOf(progress, a.id) - boxOf(progress, b.id))
    return { ...empty, queue: learned.slice(0, PRACTICE_LIMIT).map(review), reserve: [], fresh: [] }
  }

  // Trộn trước khi sắp theo ngày hẹn để các từ cùng ngày không ra theo đúng thứ tự đã học.
  const due = dueWords(shuffle(words, rng), progress, today).slice(0, REVIEW_LIMIT)
  const candidates = freshWords(words, progress, settings).map((word) => word.id)
  const quota = mode === 'more' ? EXTRA_NEW : Math.max(0, settings.newPerDay - newTakenToday(words, progress, today))
  const fresh = candidates.slice(0, quota)
  return {
    ...empty,
    queue: [...due.map(review), ...fresh.map(introStep), ...shuffle(fresh, rng).map((id) => quizStep(id, 'meaning'))],
    reserve: candidates.slice(quota),
    fresh,
  }
}

export function currentStep(session: Session): Step | null {
  return session.queue[session.position] ?? null
}

/** Qua thẻ giới thiệu. */
export function advance(session: Session): Session {
  if (currentStep(session)?.type !== 'intro') return session
  return { ...session, position: session.position + 1 }
}

/** "Biết rồi": bỏ từ đang giới thiệu và thế từ kế tiếp vào đúng chỗ, để vẫn học đủ số từ mới. */
export function skipKnown(session: Session): Session {
  const step = currentStep(session)
  if (step?.type !== 'intro') return session
  const [replacement, ...reserve] = session.reserve
  const queue = session.queue.filter((item) => item.wordId !== step.wordId)
  const fresh = session.fresh.filter((id) => id !== step.wordId)
  if (!replacement) return { ...session, queue, fresh }
  queue.splice(session.position, 0, introStep(replacement))
  queue.push(quizStep(replacement, 'meaning'))
  return { ...session, queue, reserve, fresh: [...fresh, replacement] }
}

export function answer(session: Session, correct: boolean): Session {
  const step = currentStep(session)
  if (step?.type !== 'quiz') return session
  const firstTry = step.wordId in session.firstTry ? session.firstTry : { ...session.firstTry, [step.wordId]: correct }
  const queue = correct ? session.queue : [...session.queue, { ...step, retry: true }]
  return { ...session, queue, firstTry, position: session.position + 1 }
}

function quizWords(queue: readonly Step[]): Set<string> {
  return new Set(queue.filter((step) => step.type === 'quiz').map((step) => step.wordId))
}

/** Tiến độ tính theo số từ: từ đang chờ hỏi lại thì chưa xong. */
export function sessionCount(session: Session): { done: number; total: number } {
  const total = quizWords(session.queue).size
  return { done: total - quizWords(session.queue.slice(session.position)).size, total }
}

export interface SessionSummary {
  total: number
  /** Số từ đúng ngay lần đầu. */
  correct: number
  fresh: number
  missed: string[]
}

export function summarize(session: Session): SessionSummary {
  const results = Object.entries(session.firstTry)
  return {
    total: quizWords(session.queue).size,
    correct: results.filter(([, ok]) => ok).length,
    fresh: session.fresh.length,
    missed: results.filter(([, ok]) => !ok).map(([id]) => id),
  }
}

/** Tiến độ sau lần trả lời đầu của một từ. */
export function applyAnswer(progress: Progress | undefined, correct: boolean, mode: Mode, today: string): Progress {
  if (progress?.status !== 'learning') return startLearning(today)
  // Chưa tới hạn mà vẫn được hỏi nghĩa là đã trả lời ở tab khác: không nâng mức hai lần.
  if (mode === 'practice' || progress.due > today) return practice(progress, correct, today)
  return review(progress, correct, today)
}
