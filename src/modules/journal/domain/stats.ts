/** Thống kê từ tập các ngày đã viết (YYYY-MM-DD), và ô lịch của một tháng. */
import { addDaysIso } from '@/shared/lib/date'

/** Số ngày viết liền tới hôm nay. Hôm nay chưa viết thì chuỗi chưa đứt: tính tới hôm qua. */
export function currentStreak(written: ReadonlySet<string>, today: string): number {
  let day = written.has(today) ? today : addDaysIso(today, -1)
  let count = 0
  while (written.has(day)) {
    count++
    day = addDaysIso(day, -1)
  }
  return count
}

export function longestStreak(written: ReadonlySet<string>): number {
  let best = 0
  let run = 0
  let previous: string | null = null
  for (const day of [...written].sort()) {
    run = previous !== null && addDaysIso(previous, 1) === day ? run + 1 : 1
    best = Math.max(best, run)
    previous = day
  }
  return best
}

function daysInMonth(month: string): number {
  const [year = 0, number = 1] = month.split('-').map(Number)
  return new Date(Date.UTC(year, number, 0)).getUTCDate()
}

/** Số ngày đã viết trên số ngày đã qua của tháng. */
export function monthProgress(written: ReadonlySet<string>, month: string, today: string) {
  const current = today.slice(0, 7)
  const elapsed = month < current ? daysInMonth(month) : month === current ? Number(today.slice(8)) : 0
  return { written: [...written].filter((day) => day.startsWith(`${month}-`) && day <= today).length, elapsed }
}

/** Các ô của lịch tháng, tuần bắt đầu từ thứ Hai; null là ô trống. */
export function monthGrid(month: string): (string | null)[] {
  const leading = (new Date(`${month}-01T00:00:00Z`).getUTCDay() + 6) % 7
  const days = Array.from({ length: daysInMonth(month) }, (_, index) => `${month}-${String(index + 1).padStart(2, '0')}`)
  const cells: (string | null)[] = [...Array<null>(leading).fill(null), ...days]
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
