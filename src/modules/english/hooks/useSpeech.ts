/** Đọc từ bằng giọng có sẵn của máy (speechSynthesis): không tải gì từ ngoài, không tốn tiền. */
import { useCallback, useEffect } from 'react'
import { pickVoice } from '@/modules/english/domain/voice'

function engine(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

export function useSpeech(): { supported: boolean; speak: (text: string) => void } {
  const supported = engine() !== null

  useEffect(() => {
    // Một số trình duyệt trả danh sách giọng rỗng ở lần hỏi đầu: hỏi sớm để lúc đọc đã có.
    engine()?.getVoices()
    // Rời trang thì im luôn.
    return () => engine()?.cancel()
  }, [])

  const speak = useCallback((text: string) => {
    const speech = engine()
    if (!speech) return
    speech.cancel()
    const utterance = new SpeechSynthesisUtterance(text)
    utterance.lang = 'en-US'
    utterance.rate = 0.9
    const voice = pickVoice(speech.getVoices())
    if (voice) utterance.voice = voice
    speech.speak(utterance)
  }, [])

  return { supported, speak }
}
