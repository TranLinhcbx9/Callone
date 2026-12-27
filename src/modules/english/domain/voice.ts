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

/** Thời gian chờ tối đa cho một lượt đọc, phòng khi trình duyệt không báo đọc xong. */
export function speechMs(text: string, rate: number): number {
  return 1500 + (90 * text.length) / rate
}
