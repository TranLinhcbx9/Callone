/** Cảnh của Nghe chép: tự soạn, một nữ một nam. */
import type { CastRole } from '@/modules/english/domain/voice'

export type SceneIcon = 'plant' | 'key' | 'coffee' | 'briefcase' | 'drum' | 'train' | 'gift' | 'moon'

export interface SceneLine {
  who: CastRole
  en: string
  vi: string
  /** Chỉ ghi khi giúp ích cho việc nghe. */
  note?: string
}

export interface Scene {
  /** Đã phát hành thì không đổi: nháp và điểm trên máy người học gắn với id này. */
  id: string
  /** Tăng khi đổi lời thoại: nháp cũ bị bỏ, điểm vẫn giữ. */
  rev: number
  level: 1 | 2 | 3
  title: string
  /** Bối cảnh, không lộ cái kết và không trích lời thoại. */
  setting: string
  icon: SceneIcon
  /** Góc màu của IconTile. */
  hue: number
  cast: Readonly<Record<CastRole, string>>
  lines: readonly SceneLine[]
}
