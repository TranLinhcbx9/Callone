/** Hôm nay cần ôn gì và còn được học bao nhiêu từ mới. */
import { isDue, wordStatus } from '@/modules/english/domain/schedule'
import { OWN_TOPIC_ID, type LearningProgress, type ProgressMap, type Settings, type Word } from '@/modules/english/domain/types'
import { addDaysIso } from '@/shared/lib/date'

function learningOf(progress: ProgressMap, id: string): LearningProgress | null {
  const entry = progress[id]
  return entry?.status === 'learning' ? entry : null
}

/** Trễ nhất trước, cùng ngày thì từ nhớ kém hơn trước. */
export function dueWords(words: readonly Word[], progress: ProgressMap, today: string): Word[] {
  return words
    .filter((word) => isDue(progress[word.id], today))
    .sort((a, b) => {
      const left = learningOf(progress, a.id)!
      const right = learningOf(progress, b.id)!
      return left.due.localeCompare(right.due) || left.box - right.box
    })
}

/** Từ chưa học: từ tự thêm trước (người dùng thêm vì muốn học), rồi theo thứ tự chủ đề. */
export function freshWords(words: readonly Word[], progress: ProgressMap, settings: Settings): Word[] {
  const off = new Set(settings.disabledTopics)
  const open = words.filter((word) => !progress[word.id] && (word.topicId === OWN_TOPIC_ID || !off.has(word.topicId)))
  const own = open.filter((word) => word.topicId === OWN_TOPIC_ID)
  return [...own, ...open.filter((word) => word.topicId !== OWN_TOPIC_ID)]
}

export function newTakenToday(words: readonly Word[], progress: ProgressMap, today: string): number {
  return words.filter((word) => learningOf(progress, word.id)?.since === today).length
}

export interface Overview {
  /** Số từ đến hạn ôn. */
  due: number
  /** Số từ mới còn lấy được hôm nay. */
  fresh: number
  learned: number
  mastered: number
  /** Số từ sẽ đến hạn tính tới ngày mai. */
  dueTomorrow: number
}

export function overview(words: readonly Word[], progress: ProgressMap, settings: Settings, today: string): Overview {
  const quota = Math.max(0, settings.newPerDay - newTakenToday(words, progress, today))
  const statuses = words.map((word) => wordStatus(progress[word.id]))
  return {
    due: dueWords(words, progress, today).length,
    fresh: Math.min(quota, freshWords(words, progress, settings).length),
    learned: statuses.filter((status) => status === 'learning' || status === 'mastered').length,
    mastered: statuses.filter((status) => status === 'mastered').length,
    dueTomorrow: dueWords(words, progress, addDaysIso(today, 1)).length,
  }
}
