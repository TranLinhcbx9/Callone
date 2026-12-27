import type { Line } from '@/modules/english/content/types'
import type { Tile } from '@/modules/english/domain/tiles'

/** Hai câu dễ nghe nhầm. */
export interface ListenPair {
  /** 'pair/<slug>'. Không đổi, không xóa sau khi phát hành. */
  id: string
  a: Line
  b: Line
  /** Tiếng Việt: hai câu khác nhau chỗ nào. */
  note: string
}

export type Side = 'a' | 'b'

export interface Sentence {
  /** '<situationId>/<số lượt>/<them|you>' */
  id: string
  en: string
  vi: string
}

export interface PairQuestion {
  kind: 'pair'
  id: string
  pair: ListenPair
  /** Câu máy đọc. */
  played: Side
  /** Thứ tự hai lựa chọn trên màn hình. */
  order: readonly [Side, Side]
}

export interface DictationQuestion extends Sentence {
  kind: 'dictation'
  tiles: readonly Tile[]
}

export type Question = PairQuestion | DictationQuestion

export interface Answer {
  correct: boolean
  gaveUp: boolean
  /** Câu đã chọn, với câu hỏi loại cặp. */
  side?: Side
}
