/**
 * Điều phối các lượt đọc: cả module chỉ có một lượt chạy tại một thời điểm, và mỗi lượt kết thúc đúng một lần.
 * Thuần: máy đọc và đồng hồ đưa từ ngoài vào.
 */
import { speechMs, type CastRole } from '@/modules/english/domain/voice'

export interface SpeechRequest {
  text: string
  rate: number
  pitch: number
  /** Nhân vật của cảnh. Có thì giọng và cao độ lấy theo vai, bỏ qua `pitch`. */
  cast?: CastRole
}

export interface SpeechPort {
  speak(request: SpeechRequest, done: () => void): void
  cancel(): void
}

export interface SpeechClock {
  set(run: () => void, ms: number): number
  clear(id: number): void
  soon(run: () => void): void
}

/** end: đọc xong, máy báo lỗi, hoặc hết speechMs. */
export type SpeechOutcome = 'end' | 'stopped' | 'replaced'

export interface SpeechRunner {
  start(owner: object, request: SpeechRequest, onSettled: (outcome: SpeechOutcome) => void): void
  /** Chỉ dừng nếu lượt đang chạy là của owner. */
  stop(owner: object): void
}

interface Run {
  timer?: number
  onSettled: (outcome: SpeechOutcome) => void
}

export function createSpeechRunner(port: SpeechPort | null, clock: SpeechClock): SpeechRunner {
  let current: Run | null = null
  // Giữ cả sau khi hết giờ: lúc đó máy có thể vẫn đang đọc câu của người này, rời trang phải dừng được.
  let speaker: object | null = null

  const clearTimer = (run: Run) => {
    if (run.timer !== undefined) clock.clear(run.timer)
  }

  const finish = (run: Run) => {
    // Sự kiện của lượt cũ (ví dụ error do cancel gây ra) tới muộn thì bỏ.
    if (current !== run) return
    current = null
    clearTimer(run)
    run.onSettled('end')
  }

  return {
    start(owner, request, onSettled) {
      const previous = current
      const run: Run = { onSettled }
      // Đổi lượt trước khi cancel, để sự kiện do cancel gây ra thuộc về lượt đã hết hiệu lực.
      current = run
      speaker = owner
      if (previous) clearTimer(previous)
      if (port) {
        port.cancel()
        run.timer = clock.set(() => finish(run), speechMs(request.text, request.rate))
        // Gọi ngay, không hoãn: iPhone chỉ cho đọc khi còn trong cú chạm.
        port.speak(request, () => finish(run))
      } else {
        clock.soon(() => finish(run))
      }
      // Báo sau cùng: nếu nơi nghe đọc câu khác ngay thì trạng thái đã nhất quán.
      previous?.onSettled('replaced')
    },

    stop(owner) {
      if (speaker !== owner) return
      const run = current
      current = null
      speaker = null
      if (run) clearTimer(run)
      port?.cancel()
      run?.onSettled('stopped')
    },
  }
}
