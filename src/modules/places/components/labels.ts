/**
 * Chữ hiển thị dùng chung cho dòng quán, trang quán, bộ lọc và form, để một thứ chỉ có một cách gọi.
 */
import { MEAL_TIMES, PRICE_BANDS, formatVisitedMonth } from '@/modules/places/domain/form'
import type { MealTime, PlaceStatus, PriceBand, Role } from '@/modules/places/domain/types'

export const STATUS_OPTIONS: readonly { value: PlaceStatus; label: string }[] = [
  { value: 'eaten', label: 'Đã ăn' },
  { value: 'want', label: 'Muốn thử' },
]

export function priceLabel(band: PriceBand | null): string | null {
  return PRICE_BANDS.find((item) => item.value === band)?.label ?? null
}

/** "Sáng, Trưa" theo thứ tự trong ngày, rỗng nếu không chọn buổi nào. */
export function mealTimeLabel(times: readonly MealTime[]): string {
  return MEAL_TIMES.filter((meal) => times.includes(meal.value))
    .map((meal) => meal.label)
    .join(', ')
}

/** "ăn 03/2026", null nếu chưa ghi tháng. */
export function visitedLabel(month: string | null): string | null {
  return month === null ? null : `ăn ${formatVisitedMonth(month)}`
}

/** Phải nói rõ sao là của ai: người xem không được tưởng đó là sao Google. */
export const STARS_NOTE: Readonly<Record<Role, string>> = {
  edit: 'Sao là điểm bạn tự chấm, không phải sao Google.',
  view: 'Sao là điểm của người lập danh sách, không phải sao Google.',
}

export const RATING_LABEL: Readonly<Record<Role, string>> = {
  edit: 'Điểm của bạn',
  view: 'Điểm của chủ danh sách',
}
