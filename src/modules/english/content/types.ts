/** Hình dạng nội dung các bài giao tiếp. Chữ tiếng Anh nằm ở `en`, phần còn lại là tiếng Việt. */

export interface Line {
  en: string
  vi: string
}

export interface WrongReply {
  en: string
  /** Tiếng Việt, nói rõ sai ở đâu. */
  why: string
}

export interface ReplySet {
  reply: Line
  wrong: readonly [WrongReply, WrongReply]
}

export interface Turn extends ReplySet {
  /** Bỏ trống chỉ ở lượt đầu, khi người học mở lời trước (hỏi đường). */
  partner?: Line
  /** Ý người học muốn nói, ví dụ 'cỡ nhỏ'. Luôn hiện, nhờ vậy chỉ một câu đáp hợp lý. */
  cue: string
}

export interface Phrase {
  /** '<situationId>/<slug>' hoặc 'core/<slug>'. Viết tay, không đổi, không xóa sau khi phát hành. */
  id: string
  /** 3 đến 10 từ. */
  en: string
  /** Câu cần nói, bằng tiếng Việt. */
  vi: string
  /** Hoàn cảnh: 'Người ta nói nhanh quá'. */
  cue: string
  note?: string
  /** Cách nói khác, hiện ở mặt sau thẻ: "Nói thế này cũng được". */
  alt?: readonly string[]
  /** Thứ tự khác của đúng các từ trong en, cũng chấm đúng khi ghép. */
  orders?: readonly string[]
}

export type SituationIcon =
  | 'handshake'
  | 'ear'
  | 'cloud'
  | 'coffee'
  | 'utensils'
  | 'bag'
  | 'map'
  | 'car'
  | 'bed'
  | 'briefcase'
  | 'phone'
  | 'health'

export type SituationGroup = 'meet' | 'food' | 'travel' | 'daily'

export interface Situation {
  /** kebab-case, không dấu chấm vì nằm trong URL. */
  id: string
  group: SituationGroup
  title: string
  goal: string
  setting: string
  partnerName: string
  level: 1 | 2
  icon: SituationIcon
  /** 18, 62, 112, 168, 215, 262, 305 hoặc 350. */
  hue: number
  /** 5 hoặc 6 lượt. */
  turns: readonly Turn[]
  closing?: Line
  /** Đúng 5 mẫu câu. */
  phrases: readonly Phrase[]
  tip: { title: string; explain: string; wrong: string; right: string }
}
