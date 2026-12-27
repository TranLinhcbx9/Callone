/**
 * Chỗ duy nhất chạm nhận giọng của trình duyệt. Tắt sẵn: chỉ tạo khi người dùng đã bật, vì trình duyệt có thể gửi
 * giọng nói cho hãng làm ra nó. Hỏng hay không nghe ra thì trả rỗng, không bao giờ chặn cuộc nói chuyện.
 */

interface ResultList {
  readonly length: number
  readonly [index: number]: { readonly length: number; readonly [index: number]: { readonly transcript: string } }
}

interface Recognition {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  processLocally?: boolean
  onresult: ((event: { results: ResultList }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

export interface RecognitionClass {
  new (): Recognition
  available?: (options: { langs: string[]; processLocally: boolean }) => Promise<string>
}

export interface Transcriber {
  /** Dừng nghe rồi trả các bản chữ có thể có, chắc nhất đứng đầu. Không quá 1,5 giây. */
  finish(): Promise<string[]>
  abort(): void
}

const FINISH_MS = 1500
const MAX_ALTERNATIVES = 3

function recognitionClass(): RecognitionClass | undefined {
  if (typeof window === 'undefined') return undefined
  const host = window as { SpeechRecognition?: RecognitionClass; webkitSpeechRecognition?: RecognitionClass }
  return host.SpeechRecognition ?? host.webkitSpeechRecognition
}

/**
 * both: vừa ghi âm vừa nghe chữ được. alone: Android chỉ cho một bên giữ micro, nên chỉ nghe chữ khi không ghi âm.
 * none: không có, hoặc iPhone (Safari hỏng khi nghe và nói xen kẽ).
 */
export type HearingMode = 'both' | 'alone' | 'none'

export function hearingModeOf(hasRecognition: boolean, userAgent: string, touchPoints: number): HearingMode {
  // iPad tự nhận là máy Mac, chỉ khác ở màn cảm ứng.
  const apple = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && touchPoints > 1)
  if (!hasRecognition || apple) return 'none'
  return /Android/.test(userAgent) ? 'alone' : 'both'
}

export function hearingMode(): HearingMode {
  if (typeof navigator === 'undefined') return 'none'
  return hearingModeOf(recognitionClass() !== undefined, navigator.userAgent, navigator.maxTouchPoints)
}

/** Ghép các đoạn thành từng bản chữ: bản thứ n lấy cách nghe thứ n của mỗi đoạn, thiếu thì lấy cách chắc nhất. */
export function readTexts(results: ResultList): string[] {
  const parts = Array.from({ length: results.length }, (_, i) => results[i]!)
  const texts = Array.from({ length: MAX_ALTERNATIVES }, (_, n) =>
    parts
      .map((part) => (part[n] ?? part[0])?.transcript.trim() ?? '')
      .filter(Boolean)
      .join(' '),
  )
  return [...new Set(texts)].filter(Boolean)
}

/** `continuous`: nghe tới khi được bảo dừng. Không thì trình duyệt tự dừng khi người học im, và gọi `onStopped`. */
export function createTranscriber(
  options: { continuous: boolean; onStopped?: () => void },
  Recognizer: RecognitionClass | undefined = recognitionClass(),
): Transcriber {
  let recognition: Recognition | null = null
  let texts: string[] = []
  let ended = false
  let closed = false
  let settle: (() => void) | null = null

  const end = () => {
    ended = true
    settle?.()
    if (!closed && texts.length > 0) options.onStopped?.()
  }

  const start = async () => {
    if (!Recognizer) return end()
    let local = false
    try {
      // Chỉ xin nhận ngay trên máy khi chắc là có: trình duyệt không hỗ trợ sẽ lặng lẽ bỏ qua thuộc tính này.
      local = (await Recognizer.available?.({ langs: ['en-US'], processLocally: true })) === 'available'
    } catch {
      // Không hỏi được thì dùng cách thường.
    }
    if (closed) return end()
    try {
      const current = new Recognizer()
      recognition = current
      current.lang = 'en-US'
      current.continuous = options.continuous
      current.interimResults = true
      current.maxAlternatives = MAX_ALTERNATIVES
      if (local) current.processLocally = true
      current.onresult = (event) => {
        texts = readTexts(event.results)
      }
      // Sau lỗi luôn có end.
      current.onerror = () => {}
      current.onend = end
      current.start()
    } catch {
      end()
    }
  }
  void start()

  return {
    finish() {
      closed = true
      return new Promise((resolve) => {
        const done = () => {
          window.clearTimeout(timer)
          settle = null
          resolve(texts)
        }
        const timer = window.setTimeout(() => {
          recognition?.abort()
          done()
        }, FINISH_MS)
        settle = done
        if (ended) done()
        else recognition?.stop()
      })
    },
    abort() {
      closed = true
      recognition?.abort()
    },
  }
}
