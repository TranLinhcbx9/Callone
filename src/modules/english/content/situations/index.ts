import { coffee } from '@/modules/english/content/situations/coffee'
import type { Situation, SituationGroup } from '@/modules/english/content/types'

export const SITUATION_GROUPS: readonly { id: SituationGroup; title: string }[] = [
  { id: 'meet', title: 'Bắt chuyện' },
  { id: 'food', title: 'Ăn uống, mua sắm' },
  { id: 'travel', title: 'Đi lại' },
  { id: 'daily', title: 'Công việc, việc cần' },
]

/** Theo đúng thứ tự học: nhóm trước, trong nhóm thì bài dễ trước. */
export const SITUATIONS: readonly Situation[] = [coffee]

export function findSituation(id: string): Situation | undefined {
  return SITUATIONS.find((situation) => situation.id === id)
}
