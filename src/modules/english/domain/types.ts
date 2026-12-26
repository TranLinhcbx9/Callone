/** Kiểu dữ liệu của module Học tiếng Anh. Ngày luôn là YYYY-MM-DD theo giờ Việt Nam. */

export interface Word {
  /** Từ soạn sẵn dùng chính chữ tiếng Anh viết thường; từ tự thêm dùng newId(). */
  id: string
  en: string
  vi: string
  example?: string
  exampleVi?: string
  topicId: string
}

export interface Topic {
  id: string
  title: string
}

/** Chủ đề ảo gom các từ người dùng tự thêm. */
export const OWN_TOPIC_ID = 'mine'

export interface LearningProgress {
  status: 'learning'
  /** Mức nhớ 1 đến 6, quyết định bao lâu nữa hỏi lại và hỏi kiểu gì. */
  box: number
  due: string
  /** Ngày học từ này lần đầu, để đếm số từ mới trong ngày. */
  since: string
}

/** Người dùng bấm "Biết rồi": không bao giờ hỏi. */
export interface KnownProgress {
  status: 'known'
  since: string
}

export type Progress = LearningProgress | KnownProgress

export type ProgressMap = Readonly<Record<string, Progress>>

export type WordStatus = 'new' | 'learning' | 'mastered' | 'known'

export const NEW_PER_DAY = [5, 10, 15, 20] as const
export type NewPerDay = (typeof NEW_PER_DAY)[number]

export interface Settings {
  newPerDay: NewPerDay
  autoSpeak: boolean
  /** Chủ đề tạm không lấy từ mới. Từ đã học trong đó vẫn được ôn. */
  disabledTopics: readonly string[]
}

export const DEFAULT_SETTINGS: Settings = { newPerDay: 5, autoSpeak: true, disabledTopics: [] }
