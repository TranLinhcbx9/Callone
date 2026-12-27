/** Chọn giọng đọc tiếng Anh trong các giọng máy có. */

interface VoiceLike {
  name: string
  lang: string
  default: boolean
}

// Không lấy bừa giọng en-US đầu tiên: máy Apple xếp cả giọng đùa (Albert, Bahh...) lên đầu danh sách.
const GOOD_VOICES = /samantha|google us english|microsoft (aria|jenny|guy|zira|david|mark)/i

// Android ghi "en_US", nơi khác ghi "en-US".
const language = (voice: VoiceLike) => voice.lang.replace('_', '-')

/** undefined: để trống, máy tự chọn giọng theo ngôn ngữ của câu. */
export function pickVoice<T extends VoiceLike>(voices: readonly T[]): T | undefined {
  return (
    voices.find((voice) => language(voice) === 'en-US' && GOOD_VOICES.test(voice.name)) ??
    voices.find((voice) => voice.default && language(voice).startsWith('en-'))
  )
}

/** Hai nhân vật của một cảnh: nữ và nam. */
export type CastRole = 'f' | 'm'

export interface CastVoice<T> {
  /** undefined: máy không có giọng Anh nào chọn được, để máy tự chọn. */
  voice: T | undefined
  pitch: number
}

const FEMALE = /\b(samantha|karen|aria|jenny|zira)\b/i
const MALE = /\b(daniel|guy|david|mark)\b/i
const NOVELTY = /\b(albert|bahh|bells|boing|bubbles|cellos|jester|organ|trinoids|whisper|wobble|zarvox|bad news|good news)\b/i

/**
 * Giọng và cao độ cho hai nhân vật. Chỉ để cao độ tự nhiên khi chắc chắn có một nữ và một nam; còn lại (một giọng,
 * hay hai giọng không rõ nam nữ như trên Android) thì kéo cao độ ra hai phía để vẫn nghe ra hai người.
 */
export function pickCast<T extends VoiceLike & { localService?: boolean }>(voices: readonly T[]): Record<CastRole, CastVoice<T>> {
  const english = voices.filter((voice) => language(voice).startsWith('en-') && !NOVELTY.test(voice.name))
  // Giọng có sẵn trên máy trước: app phải đọc được khi mất mạng.
  const usable = [...english.filter((voice) => voice.localService), ...english.filter((voice) => !voice.localService)]
  const women = usable.filter((voice) => FEMALE.test(voice.name))
  const men = usable.filter((voice) => MALE.test(voice.name))
  const woman = women[0]
  if (woman) {
    const man = men.find((voice) => language(voice) === language(woman)) ?? men[0]
    if (man) return { f: { voice: woman, pitch: 1 }, m: { voice: man, pitch: 1 } }
  }
  const man = men[0]
  const f = woman ?? usable.find((voice) => voice !== man) ?? man
  const m = man ?? usable.find((voice) => voice !== f) ?? f
  return { f: { voice: f, pitch: 1.15 }, m: { voice: m, pitch: 0.8 } }
}

/** Thời gian chờ tối đa cho một lượt đọc, phòng khi trình duyệt không báo đọc xong. */
export function speechMs(text: string, rate: number): number {
  return 1500 + (90 * text.length) / rate
}
