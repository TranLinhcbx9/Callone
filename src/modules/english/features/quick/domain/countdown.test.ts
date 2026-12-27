import { describe, expect, it } from 'vitest'
import { pauseCountdown, resumeCountdown, startCountdown, timeLeft } from '@/modules/english/features/quick/domain/countdown'

describe('countdown', () => {
  const clock = startCountdown(10_000, 1_000)

  it('chạy xuống và dừng ở 0', () => {
    expect(timeLeft(clock, 1_000)).toBe(10_000)
    expect(timeLeft(clock, 5_000)).toBe(6_000)
    expect(timeLeft(clock, 99_000)).toBe(0)
  })

  it('mốc cũ hơn since không cho thêm thời gian', () => {
    expect(timeLeft(clock, 900)).toBe(10_000)
  })

  it('dừng thì đứng yên, chạy tiếp phần còn lại', () => {
    const paused = pauseCountdown(clock, 'hidden', 4_000)
    expect(timeLeft(paused, 60_000)).toBe(7_000)
    const resumed = resumeCountdown(paused, 'hidden', 60_000)
    expect(timeLeft(resumed, 62_000)).toBe(5_000)
  })

  it('hai lý do dừng thì phải gỡ cả hai', () => {
    const both = pauseCountdown(pauseCountdown(clock, 'replay', 2_000), 'hidden', 3_000)
    const one = resumeCountdown(both, 'replay', 8_000)
    expect(one.since).toBeNull()
    expect(timeLeft(one, 20_000)).toBe(9_000)
    expect(resumeCountdown(one, 'hidden', 20_000).since).toBe(20_000)
  })

  it('dừng hay chạy lặp lại không đổi gì', () => {
    const paused = pauseCountdown(clock, 'replay', 2_000)
    expect(pauseCountdown(paused, 'replay', 5_000)).toBe(paused)
    expect(resumeCountdown(clock, 'replay', 5_000)).toBe(clock)
  })
})
