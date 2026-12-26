/** Kiểu câu hỏi và các lựa chọn. */
import { meaningsOverlap } from '@/modules/english/domain/answer'
import type { Word } from '@/modules/english/domain/types'

/** meaning: từ → chọn nghĩa. word: nghĩa → chọn từ. listen: nghe → chọn nghĩa. type: nghĩa → gõ từ. */
export type QuizKind = 'meaning' | 'word' | 'listen' | 'type'

/** Nhớ càng chắc thì hỏi càng khó: nhận ra, rồi nghe, rồi tự viết. */
export function quizKind(box: number, canSpeak: boolean): QuizKind {
  if (box <= 1) return 'meaning'
  if (box === 2) return 'word'
  if (box === 3) return canSpeak ? 'listen' : 'meaning'
  return 'type'
}

export function shuffle<T>(items: readonly T[], rng: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[result[i], result[j]] = [result[j]!, result[i]!]
  }
  return result
}

/** Đáp án cùng 3 từ gây nhiễu, ưu tiên cùng chủ đề. Không hai lựa chọn nào trùng nghĩa: sẽ có hai đáp án đúng. */
export function pickOptions(target: Word, pool: readonly Word[], rng: () => number, count = 4): Word[] {
  const chosen: Word[] = [target]
  const fits = (candidate: Word) =>
    chosen.every(
      (word) =>
        word.id !== candidate.id &&
        word.en.toLowerCase() !== candidate.en.toLowerCase() &&
        !meaningsOverlap(word.vi, candidate.vi),
    )
  const near = shuffle(pool.filter((word) => word.topicId === target.topicId), rng)
  const rest = shuffle(pool.filter((word) => word.topicId !== target.topicId), rng)
  for (const candidate of [...near, ...rest]) {
    if (chosen.length >= count) break
    if (fits(candidate)) chosen.push(candidate)
  }
  return shuffle(chosen, rng)
}
