import type { LearningProgress, Progress, WordStatus } from '@/modules/english/domain/types'
import { addDaysIso } from '@/shared/lib/date'

/** Số ngày chờ sau khi vào mức 1 đến 6 (kiểu hộp Leitner: nhớ càng chắc, hỏi càng thưa). */
export const INTERVAL_DAYS = [1, 3, 7, 14, 30, 60] as const
export const MAX_BOX = INTERVAL_DAYS.length

function dueAfter(box: number, today: string): string {
  return addDaysIso(today, INTERVAL_DAYS[box - 1] ?? 1)
}

/** Từ mới sau câu hỏi đầu tiên: dù đúng hay sai cũng hỏi lại ngày mai. */
export function startLearning(today: string): LearningProgress {
  return { status: 'learning', box: 1, due: dueAfter(1, today), since: today }
}

export function review(progress: LearningProgress, correct: boolean, today: string): LearningProgress {
  const box = correct ? Math.min(progress.box + 1, MAX_BOX) : 1
  return { ...progress, box, due: dueAfter(box, today) }
}

/** Ôn thêm ngoài lịch: đúng không nâng mức (học dồn không làm giãn lịch), sai thì học lại từ đầu. */
export function practice(progress: LearningProgress, correct: boolean, today: string): LearningProgress {
  return correct ? progress : review(progress, false, today)
}

export function isDue(progress: Progress | undefined, today: string): boolean {
  return progress?.status === 'learning' && progress.due <= today
}

export function wordStatus(progress: Progress | undefined): WordStatus {
  if (!progress) return 'new'
  if (progress.status === 'known') return 'known'
  return progress.box >= MAX_BOX ? 'mastered' : 'learning'
}
