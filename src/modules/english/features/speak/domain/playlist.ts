/** Thứ tự phát lại cả cuộc nói chuyện: câu của máy, rồi giọng người học hoặc câu mẫu. Thuần. */
import type { Situation } from '@/modules/english/content/types'

export interface PlayItem {
  key: string
  turn: number
  who: 'partner' | 'you' | 'closing'
  source: 'speech' | 'take'
  text: string
  /** Đọc câu mẫu thay cho giọng người học: phải ghi nhãn, không giả là giọng họ. */
  model: boolean
}

export const PLAY_GAP_MS = 350
/** Ước lượng thời gian máy đọc một ký tự, chỉ để hiện tổng thời lượng. */
const SPEECH_CHAR_MS = 70

export function playlistOf(situation: Situation, hasTake: (turn: number) => boolean): PlayItem[] {
  const items: PlayItem[] = situation.turns.flatMap((turn, index) => {
    const you: PlayItem = {
      key: `you-${index}`,
      turn: index,
      who: 'you',
      source: hasTake(index) ? 'take' : 'speech',
      text: turn.reply.en,
      model: !hasTake(index),
    }
    if (!turn.partner) return [you]
    const partner: PlayItem = {
      key: `partner-${index}`,
      turn: index,
      who: 'partner',
      source: 'speech',
      text: turn.partner.en,
      model: false,
    }
    return [partner, you]
  })
  const { closing, turns } = situation
  if (closing) {
    items.push({ key: 'closing', turn: turns.length, who: 'closing', source: 'speech', text: closing.en, model: false })
  }
  return items
}

export function durationMs(items: readonly PlayItem[], takeMs: (turn: number) => number): number {
  const total = items.reduce(
    (sum, item) => sum + (item.source === 'take' ? takeMs(item.turn) : item.text.length * SPEECH_CHAR_MS),
    0,
  )
  return total + Math.max(0, items.length - 1) * PLAY_GAP_MS
}
