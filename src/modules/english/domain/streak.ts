import { addDaysIso } from '@/shared/lib/date'

/** Số ngày học liền tính tới hôm nay. Hôm nay chưa học thì tính tới hôm qua, chuỗi chưa đứt. */
export function currentStreak(days: readonly string[], today: string): number {
  const studied = new Set(days)
  let cursor = studied.has(today) ? today : addDaysIso(today, -1)
  let count = 0
  while (studied.has(cursor)) {
    count++
    cursor = addDaysIso(cursor, -1)
  }
  return count
}

export function longestStreak(days: readonly string[]): number {
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const day of [...new Set(days)].sort()) {
    run = previous !== null && addDaysIso(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return best
}
