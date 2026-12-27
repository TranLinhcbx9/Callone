import { addDaysIso } from '@/shared/lib/date'

export interface DayCell {
  date: string
  label: string
  studied: boolean
  isToday: boolean
  future: boolean
}

const LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'] as const

/** Tuần chứa hôm nay, từ thứ Hai đến Chủ nhật. */
export function weekOf(today: string, days: readonly string[]): DayCell[] {
  const [year, month, day] = today.split('-').map(Number) as [number, number, number]
  // Tính theo UTC để thứ trong tuần không phụ thuộc múi giờ của máy.
  const sinceMonday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7
  const studied = new Set(days)
  return LABELS.map((label, index) => {
    const date = addDaysIso(today, index - sinceMonday)
    return { date, label, studied: studied.has(date), isToday: date === today, future: date > today }
  })
}
