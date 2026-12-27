/**
 * Một lượt ôn mẫu câu: ôn câu đến hạn, giới thiệu câu mới, rồi hỏi câu mới. Chưa đạt thì hỏi lại cuối lượt.
 * Mọi hàm trả bản mới, không sửa bản cũ.
 */
import type { Phrase } from '@/modules/english/content/types'
import { shuffle } from '@/modules/english/domain/question'
import { applyAnswer, type Mode } from '@/modules/english/domain/session'
import { isBuilt, tilesOf, type Tile } from '@/modules/english/domain/tiles'
import type { Progress, ProgressMap } from '@/modules/english/domain/types'
import {
  DAILY_NEW,
  DUE_LIMIT,
  EXTRA_NEW,
  PRACTICE_LIMIT,
  duePhrases,
  freshPhrases,
  isLearning,
  newTakenToday,
} from '@/modules/english/features/phrases/domain/phraseToday'

/** tiles: ghép mảnh, máy chấm. flip: nói to, lật thẻ, tự chấm. */
export type AskKind = 'tiles' | 'flip'

export type PhraseStep = { type: 'intro'; id: string } | { type: 'ask'; id: string; kind: AskKind; retry: boolean }

export interface PhraseSession {
  mode: Mode
  queue: readonly PhraseStep[]
  position: number
  /** Câu mới của lượt này. */
  fresh: readonly string[]
  /** Kết quả lần chấm đầu của từng câu. */
  firstTry: Readonly<Record<string, boolean>>
}

/** Câu mới và mức 1, 2 để máy chấm: chỉ tự chấm sau khi đã ghép đúng hai lần. */
const FLIP_FROM = 3

export function askKind(progress: Progress | undefined): AskKind {
  return isLearning(progress) && progress.box >= FLIP_FROM ? 'flip' : 'tiles'
}

const askStep = (id: string, kind: AskKind): PhraseStep => ({ type: 'ask', id, kind, retry: false })

export interface PhraseSessionInput {
  /** Theo thứ tự học câu mới, xem orderedPhrases. */
  ordered: readonly Phrase[]
  progress: ProgressMap
  today: string
  mode: Mode
  rng: () => number
}

export function createPhraseSession({ ordered, progress, today, mode, rng }: PhraseSessionInput): PhraseSession {
  const empty = { mode, position: 0, firstTry: {} }
  const review = (phrase: Phrase) => askStep(phrase.id, askKind(progress[phrase.id]))

  if (mode === 'practice') {
    const boxOf = (phrase: Phrase) => {
      const entry = progress[phrase.id]
      return isLearning(entry) ? entry.box : 1
    }
    const learned = shuffle(ordered.filter((phrase) => isLearning(progress[phrase.id])), rng)
    learned.sort((a, b) => boxOf(a) - boxOf(b))
    return { ...empty, queue: learned.slice(0, PRACTICE_LIMIT).map(review), fresh: [] }
  }

  // Trộn trước khi sắp theo ngày hẹn để các câu cùng ngày không ra theo đúng thứ tự đã học.
  const due = duePhrases(shuffle(ordered, rng), progress, today).slice(0, DUE_LIMIT)
  const quota = mode === 'more' ? EXTRA_NEW : Math.max(0, DAILY_NEW - newTakenToday(ordered, progress, today))
  const fresh = freshPhrases(ordered, progress)
    .slice(0, quota)
    .map((phrase) => phrase.id)
  return {
    ...empty,
    queue: [
      ...due.map(review),
      ...fresh.map((id): PhraseStep => ({ type: 'intro', id })),
      ...shuffle(fresh, rng).map((id) => askStep(id, 'tiles')),
    ],
    fresh,
  }
}

export function currentStep(session: PhraseSession): PhraseStep | null {
  return session.queue[session.position] ?? null
}

/** Qua thẻ giới thiệu. */
export function advance(session: PhraseSession): PhraseSession {
  if (currentStep(session)?.type !== 'intro') return session
  return { ...session, position: session.position + 1 }
}

/** Qua một câu hỏi. Chưa đạt thì xếp lại cuối hàng, luôn là ghép câu vì câu đó vừa về mức 1. */
export function answer(session: PhraseSession, passed: boolean): PhraseSession {
  const step = currentStep(session)
  if (step?.type !== 'ask') return session
  const firstTry = step.id in session.firstTry ? session.firstTry : { ...session.firstTry, [step.id]: passed }
  const queue: readonly PhraseStep[] = passed
    ? session.queue
    : [...session.queue, { ...step, kind: 'tiles', retry: true }]
  return { ...session, queue, firstTry, position: session.position + 1 }
}

/** Tiến độ sau khi chấm: chỉ lần chấm đầu của mỗi câu trong lượt mới đổi lịch. Không đổi thì trả đúng map cũ. */
export function gradePhrase(
  map: ProgressMap,
  step: PhraseStep,
  passed: boolean,
  mode: Mode,
  today: string,
): ProgressMap {
  if (step.type !== 'ask' || step.retry) return map
  return { ...map, [step.id]: applyAnswer(map[step.id], passed, mode, today) }
}

/** Chấm đạt câu cuối hàng là xong lượt, kể cả khi người học đóng app luôn mà không bấm đi tiếp. */
export function endsRound(session: PhraseSession, passed: boolean): boolean {
  return passed && currentStep(session)?.type === 'ask' && session.position === session.queue.length - 1
}

function askIds(queue: readonly PhraseStep[]): Set<string> {
  return new Set(queue.filter((step) => step.type === 'ask').map((step) => step.id))
}

/** Tiến độ tính theo số câu: câu đang chờ hỏi lại thì chưa xong. */
export function sessionCount(session: PhraseSession): { done: number; total: number } {
  const total = askIds(session.queue).size
  return { done: total - askIds(session.queue.slice(session.position)).size, total }
}

export interface RoundResult {
  total: number
  /** Số câu đạt ngay lần đầu. */
  correct: number
  fresh: number
  missed: string[]
}

export function summarizeRound(session: PhraseSession): RoundResult {
  const results = Object.entries(session.firstTry)
  return {
    total: askIds(session.queue).size,
    correct: results.filter(([, passed]) => passed).length,
    fresh: session.fresh.length,
    missed: results.filter(([, passed]) => !passed).map(([id]) => id),
  }
}

const TRAY_TRIES = 6

/** Khay mảnh của một câu. tilesOf chỉ tránh đúng `en`, nên xáo lại nếu rơi vào một thứ tự khác cũng chấm đúng. */
export function trayOf(phrase: Phrase, rng: () => number): Tile[] {
  let tiles = tilesOf(phrase.en, [], rng)
  for (let i = 1; i < TRAY_TRIES && isBuilt(tiles, phrase.en, phrase.orders); i++) {
    tiles = tilesOf(phrase.en, [], rng)
  }
  return tiles
}
