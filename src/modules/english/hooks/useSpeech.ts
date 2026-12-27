/** Đọc câu bằng giọng có sẵn của máy (speechSynthesis): không tải gì từ ngoài, không tốn tiền. */
import { useCallback, useEffect, useRef, useState } from 'react'
import { createSpeechRunner, type SpeechPort } from '@/modules/english/domain/speechRun'
import { pickCast, pickVoice, type CastRole } from '@/modules/english/domain/voice'

export interface SpeakOptions {
  /** Để biết nút nào đang đọc. Bỏ trống thì dùng chính câu đọc. */
  id?: string
  rate?: number
  pitch?: number
  /** Nhân vật của cảnh: giọng và cao độ theo vai, bỏ qua `pitch`. */
  cast?: CastRole
  /** Chỉ chạy khi lượt đọc kết thúc tự nhiên (hoặc hết giờ chờ), không chạy khi bị dừng hay bị thay. */
  onEnd?: () => void
}

const NORMAL_RATE = 0.9
export const SLOW_RATE = 0.65
export const PARTNER_PITCH = 0.85

function engine(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

// Chrome có thể thu hồi câu đang đọc khi không còn ai giữ, và khi đó không bao giờ báo đọc xong.
const alive = new Set<SpeechSynthesisUtterance>()

function browserPort(): SpeechPort | null {
  const speech = engine()
  if (!speech) return null
  return {
    speak({ text, rate, pitch, cast }, done) {
      const utterance = new SpeechSynthesisUtterance(text)
      const voices = speech.getVoices()
      const role = cast && pickCast(voices)[cast]
      const voice = role ? role.voice : pickVoice(voices)
      // Android ghi "en_US", còn utterance.lang chỉ nhận dạng gạch nối.
      utterance.lang = (role && voice?.lang.replace('_', '-')) || 'en-US'
      utterance.rate = rate
      utterance.pitch = role ? role.pitch : pitch
      if (voice) utterance.voice = voice
      utterance.onend = done
      utterance.onerror = done
      alive.clear()
      alive.add(utterance)
      speech.speak(utterance)
    },
    cancel() {
      alive.clear()
      speech.cancel()
    },
  }
}

/** Cả module dùng chung một lượt đọc. */
const runner = createSpeechRunner(browserPort(), {
  set: (run, ms) => window.setTimeout(run, ms),
  clear: (id) => window.clearTimeout(id),
  soon: (run) => queueMicrotask(run),
})

export function useSpeech(): {
  supported: boolean
  /** options.id, hoặc chính câu đang đọc. */
  speakingId: string | null
  speak: (text: string, options?: SpeakOptions) => void
  stop: () => void
  /** Gọi đồng bộ trong cú chạm đầu tiên: đọc một câu câm để iPhone cho đọc tự động về sau. */
  unlock: () => void
} {
  const supported = engine() !== null
  const [owner] = useState(() => ({}))
  const [speakingId, setSpeakingId] = useState<string | null>(null)
  const turn = useRef(0)

  useEffect(() => {
    // Một số trình duyệt trả danh sách giọng rỗng ở lần hỏi đầu: hỏi sớm để lúc đọc đã có.
    engine()?.getVoices()
    // Rời trang thì im, nhưng chỉ lượt do chính nơi này bắt đầu.
    return () => runner.stop(owner)
  }, [owner])

  const speak = useCallback(
    (text: string, options: SpeakOptions = {}) => {
      const mine = ++turn.current
      setSpeakingId(options.id ?? text)
      const request = { text, rate: options.rate ?? NORMAL_RATE, pitch: options.pitch ?? 1, cast: options.cast }
      runner.start(owner, request, (outcome) => {
        // Câu mới của chính nơi này đã đặt speakingId của nó rồi.
        if (turn.current === mine) setSpeakingId(null)
        if (outcome === 'end') options.onEnd?.()
      })
    },
    [owner],
  )

  const stop = useCallback(() => runner.stop(owner), [owner])

  const unlock = useCallback(() => {
    const speech = engine()
    if (!speech) return
    const silent = new SpeechSynthesisUtterance(' ')
    silent.volume = 0
    speech.speak(silent)
  }, [])

  return { supported, speakingId, speak, stop, unlock }
}
