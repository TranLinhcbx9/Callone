/** Đọc từ bằng giọng có sẵn của máy (speechSynthesis): không tải gì từ ngoài, không tốn tiền. */
import { useCallback, useEffect } from 'react'

function engine(): SpeechSynthesis | null {
  return typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null
}

// Android trả "en_US", nơi khác trả "en-US".
const language = (voice: SpeechSynthesisVoice) => voice.lang.replace('_', '-')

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
    const voices = speech.getVoices()
    const voice =
      voices.find((item) => language(item) === 'en-US') ?? voices.find((item) => language(item).startsWith('en-'))
    if (voice) utterance.voice = voice
    speech.speak(utterance)
  }, [])

  return { supported, speak }
}
