/** Đồ dùng chung cho các spec của module Học tiếng Anh. */
import type { Page } from '@playwright/test'

/** Gom lỗi trang và vi phạm CSP. Kiểm mảng rỗng ở cuối test. */
export function watchProblems(page: Page): string[] {
  const problems: string[] = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) problems.push(message.text())
  })
  return problems
}

/** Ghi sẵn dữ liệu trên máy (khóa không kèm tiền tố) rồi mở lại trang chính của module. */
export async function seedEnglish(page: Page, data: Record<string, unknown>): Promise<void> {
  await page.goto('/english')
  await page.evaluate((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(`callone:english:${key}`, JSON.stringify(value))
  }, data)
  await page.reload()
}

type SpeechWindow = Window & { __spoken?: string[] }

/**
 * Thay máy đọc của trình duyệt. Gọi trước lần `goto` đầu tiên.
 * missing: gỡ hẳn speechSynthesis. silent: có máy đọc nhưng không bao giờ báo đọc xong.
 * `spoken()` trả các câu đã đưa cho máy đọc kể từ lần tải trang gần nhất, không kể câu câm mở khóa.
 */
export async function fakeSpeech(
  page: Page,
  options: { missing?: boolean; silent?: boolean } = {},
): Promise<{ spoken(): Promise<string[]> }> {
  await page.addInitScript(
    ({ missing, silent }) => {
      const spoken: string[] = []
      ;(window as SpeechWindow).__spoken = spoken

      if (missing) {
        // speechSynthesis là accessor trên Window.prototype: phải xóa ở đó thì 'speechSynthesis' in window mới sai.
        delete (Window.prototype as { speechSynthesis?: unknown }).speechSynthesis
        delete (window as { speechSynthesis?: unknown }).speechSynthesis
        return
      }

      class FakeUtterance {
        text: string
        lang = ''
        rate = 1
        pitch = 1
        volume = 1
        voice = null
        onend: (() => void) | null = null
        onerror: (() => void) | null = null
        constructor(text = '') {
          this.text = text
        }
      }

      const pending = new Map<FakeUtterance, number>()
      const synthesis = {
        speaking: false,
        pending: false,
        paused: false,
        getVoices: () => [],
        speak(utterance: FakeUtterance) {
          if (utterance.text.trim()) spoken.push(utterance.text)
          if (silent) return
          pending.set(
            utterance,
            window.setTimeout(() => {
              pending.delete(utterance)
              utterance.onend?.()
            }, 50),
          )
        },
        cancel() {
          // Như trình duyệt thật: câu bị cắt báo lỗi, không báo đọc xong.
          for (const [utterance, timer] of pending) {
            window.clearTimeout(timer)
            pending.delete(utterance)
            utterance.onerror?.()
          }
        },
        pause() {},
        resume() {},
        addEventListener() {},
        removeEventListener() {},
      }
      Object.defineProperty(window, 'speechSynthesis', { configurable: true, value: synthesis })
      Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, writable: true, value: FakeUtterance })
    },
    { missing: options.missing ?? false, silent: options.silent ?? false },
  )
  return { spoken: () => page.evaluate(() => [...((window as SpeechWindow).__spoken ?? [])]) }
}
