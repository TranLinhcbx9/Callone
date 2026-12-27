/** Hôm nay cần ôn câu nào và còn được học bao nhiêu câu mới. */
import type { Phrase } from '@/modules/english/content/types'
import type { TalkMap } from '@/modules/english/data/talk'
import { isDue } from '@/modules/english/domain/schedule'
import type { LearningProgress, Progress, ProgressMap } from '@/modules/english/domain/types'
import { addDaysIso } from '@/shared/lib/date'

/** Nghỉ lâu ngày thì câu đến hạn dồn lại: mỗi lượt chỉ ôn chừng này. */
export const DUE_LIMIT = 15
export const DAILY_NEW = 5
export const EXTRA_NEW = 5
export const PRACTICE_LIMIT = 10

export interface PhraseSources {
  situations: readonly { id: string; phrases: readonly Phrase[] }[]
  core: readonly Phrase[]
  talk: TalkMap
}

/** Thứ tự học câu mới: tình huống đã làm xong hội thoại, rồi gói cứu cánh, rồi các tình huống còn lại. */
export function orderedPhrases({ situations, core, talk }: PhraseSources): Phrase[] {
  const finished = situations.filter((situation) => talk[situation.id])
  const rest = situations.filter((situation) => !talk[situation.id])
  return [
    ...finished.flatMap((situation) => situation.phrases),
    ...core,
    ...rest.flatMap((situation) => situation.phrases),
  ]
}

export function isLearning(progress: Progress | undefined): progress is LearningProgress {
  return progress?.status === 'learning'
}

/** Trễ nhất trước, cùng ngày thì câu nhớ kém hơn trước. Không cắt bớt. */
export function duePhrases(phrases: readonly Phrase[], progress: ProgressMap, today: string): Phrase[] {
  return phrases
    .filter((phrase) => isDue(progress[phrase.id], today))
    .sort((a, b) => {
      const left = progress[a.id] as LearningProgress
      const right = progress[b.id] as LearningProgress
      return left.due.localeCompare(right.due) || left.box - right.box
    })
}

export function newTakenToday(phrases: readonly Phrase[], progress: ProgressMap, today: string): number {
  return phrases.filter((phrase) => {
    const entry = progress[phrase.id]
    return isLearning(entry) && entry.since === today
  }).length
}

export function freshPhrases(phrases: readonly Phrase[], progress: ProgressMap): Phrase[] {
  return phrases.filter((phrase) => !progress[phrase.id])
}

export function learnedCount(phrases: readonly Phrase[], progress: ProgressMap): number {
  return phrases.filter((phrase) => isLearning(progress[phrase.id])).length
}

export interface PhraseOverview {
  /** Số câu đến hạn, chưa cắt theo DUE_LIMIT để người học thấy mình đang vơi dần. */
  due: number
  /** Số câu mới còn lấy được hôm nay. */
  fresh: number
  learned: number
  /** Số câu chưa học. */
  left: number
  /** Số câu đến hạn tính tới ngày mai. */
  dueTomorrow: number
}

export function phraseOverview(phrases: readonly Phrase[], progress: ProgressMap, today: string): PhraseOverview {
  const left = freshPhrases(phrases, progress).length
  const quota = Math.max(0, DAILY_NEW - newTakenToday(phrases, progress, today))
  return {
    due: duePhrases(phrases, progress, today).length,
    fresh: Math.min(quota, left),
    learned: learnedCount(phrases, progress),
    left,
    dueTomorrow: duePhrases(phrases, progress, addDaysIso(today, 1)).length,
  }
}
