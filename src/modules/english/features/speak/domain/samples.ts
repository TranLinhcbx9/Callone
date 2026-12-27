/** Xử lý bản ghi PCM trong bộ nhớ. Thuần. */
import { levelOf } from '@/modules/english/features/speak/domain/detector'

export interface Take {
  samples: Float32Array<ArrayBuffer>
  sampleRate: number
  ms: number
}

const FRAME_MS = 20
const KEEP_BEFORE_MS = 150
const KEEP_AFTER_MS = 250
/** Khung được coi là tiếng nói khi cách khung to nhất không quá chừng này, và trên ngưỡng tuyệt đối. */
const BELOW_PEAK_DB = 30
const SPEECH_MIN_DB = -55
const TARGET_PEAK = 0.9
const MAX_GAIN = 8

const takeOf = (samples: Float32Array<ArrayBuffer>, sampleRate: number): Take => ({
  samples,
  sampleRate,
  ms: (samples.length / sampleRate) * 1000,
})

/** Cắt khoảng im đầu và cuối, chừa một chút để không cụt tiếng. */
export function trimSilence(take: Take): Take {
  const size = Math.max(1, Math.round((take.sampleRate * FRAME_MS) / 1000))
  const levels: number[] = []
  for (let at = 0; at < take.samples.length; at += size) levels.push(levelOf(take.samples.subarray(at, at + size)))
  const threshold = Math.max(levels.reduce((max, level) => Math.max(max, level), -90) - BELOW_PEAK_DB, SPEECH_MIN_DB)
  const first = levels.findIndex((level) => level >= threshold)
  if (first < 0) return take
  const last = levels.findLastIndex((level) => level >= threshold)
  const samplesIn = (ms: number) => Math.round((take.sampleRate * ms) / 1000)
  const from = Math.max(0, first * size - samplesIn(KEEP_BEFORE_MS))
  const to = Math.min(take.samples.length, (last + 1) * size + samplesIn(KEEP_AFTER_MS))
  return takeOf(take.samples.slice(from, to), take.sampleRate)
}

const peakOf = (samples: Float32Array) => samples.reduce((max, sample) => Math.max(max, Math.abs(sample)), 0)

/** Đưa đỉnh về 0,9 để nghe lại đủ to. Giới hạn khuếch đại để tiếng ồn nhỏ không thành tiếng gầm. */
export function normalizePeak(take: Take): Take {
  const peak = peakOf(take.samples)
  if (peak === 0) return take
  const gain = Math.min(MAX_GAIN, TARGET_PEAK / peak)
  return { ...take, samples: take.samples.map((sample) => sample * gain) }
}

/** `count` cột cao 0 đến 1, theo đỉnh của chính bản ghi. */
export function barsOf(take: Take, count: number): number[] {
  const peak = peakOf(take.samples)
  const size = take.samples.length / count
  return Array.from({ length: count }, (_, index) =>
    peak === 0 ? 0 : peakOf(take.samples.subarray(Math.floor(index * size), Math.ceil((index + 1) * size))) / peak,
  )
}
