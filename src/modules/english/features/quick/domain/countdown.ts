/** Đồng hồ đếm ngược. Thuần: mọi mốc thời gian là performance.now() đưa từ ngoài vào. */

/** Lý do đang dừng. Còn một lý do thì đồng hồ còn đứng. */
export type Hold = 'hidden' | 'replay'

export interface Countdown {
  /** Số ms còn lại tại mốc `since`. */
  left: number
  /** null: đang đứng. */
  since: number | null
  holds: readonly Hold[]
}

export function startCountdown(ms: number, now: number): Countdown {
  return { left: ms, since: now, holds: [] }
}

/** `now` cũ hơn `since` (mốc vẽ chưa kịp cập nhật) thì không được cho ra nhiều hơn `left`. */
export function timeLeft(countdown: Countdown, now: number): number {
  const { left, since } = countdown
  if (since === null) return left
  return Math.max(0, left - Math.max(0, now - since))
}

export function pauseCountdown(countdown: Countdown, hold: Hold, now: number): Countdown {
  if (countdown.holds.includes(hold)) return countdown
  return { left: timeLeft(countdown, now), since: null, holds: [...countdown.holds, hold] }
}

export function resumeCountdown(countdown: Countdown, hold: Hold, now: number): Countdown {
  if (!countdown.holds.includes(hold)) return countdown
  const holds = countdown.holds.filter((item) => item !== hold)
  return { left: countdown.left, since: holds.length === 0 ? now : null, holds }
}
