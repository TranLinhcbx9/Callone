import { describe, expect, it } from 'vitest'
import { barsOf, normalizePeak, trimSilence, type Take } from '@/modules/english/features/speak/domain/samples'

const RATE = 1000
const take = (samples: number[]): Take => ({ samples: Float32Array.from(samples), sampleRate: RATE, ms: samples.length })
const part = (length: number, value: number) => Array<number>(length).fill(value)

describe('trimSilence', () => {
  it('cắt im, chừa 150ms trước và 250ms sau', () => {
    const trimmed = trimSilence(take([...part(1000, 0), ...part(200, 0.5), ...part(1000, 0)]))
    expect(trimmed.ms).toBe(600)
    expect(trimmed.samples[149]).toBe(0)
    expect(trimmed.samples[150]).toBe(0.5)
  })

  it('bản toàn im thì giữ nguyên', () => {
    const silent = take(part(500, 0))
    expect(trimSilence(silent)).toBe(silent)
  })
})

describe('normalizePeak', () => {
  it('đưa đỉnh về 0,9', () => {
    expect(Math.max(...normalizePeak(take([0.3, -0.45])).samples)).toBeCloseTo(0.6)
    expect(Math.min(...normalizePeak(take([0.3, -0.45])).samples)).toBeCloseTo(-0.9)
  })

  it('khuếch đại tối đa 8 lần, bản câm giữ nguyên', () => {
    expect(normalizePeak(take([0.01])).samples[0]).toBeCloseTo(0.08)
    const silent = take([0, 0])
    expect(normalizePeak(silent)).toBe(silent)
  })
})

describe('barsOf', () => {
  it('cột theo đỉnh của chính bản ghi', () => {
    expect(barsOf(take([0.1, 0.1, 0.4, -0.4, 0, 0, 0.2, 0.2]), 4).map((bar) => Math.round(bar * 100))).toEqual([
      25, 100, 0, 50,
    ])
    expect(barsOf(take([]), 3)).toEqual([0, 0, 0])
  })
})
