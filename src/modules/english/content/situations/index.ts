import { clothes } from '@/modules/english/content/situations/clothes'
import { coffee } from '@/modules/english/content/situations/coffee'
import { directions } from '@/modules/english/content/situations/directions'
import { hotel } from '@/modules/english/content/situations/hotel'
import { meeting } from '@/modules/english/content/situations/meeting'
import { pharmacy } from '@/modules/english/content/situations/pharmacy'
import { phone } from '@/modules/english/content/situations/phone'
import { repeat } from '@/modules/english/content/situations/repeat'
import { restaurant } from '@/modules/english/content/situations/restaurant'
import { ride } from '@/modules/english/content/situations/ride'
import { weekend } from '@/modules/english/content/situations/weekend'
import { workHelp } from '@/modules/english/content/situations/work-help'
import type { Situation, SituationGroup } from '@/modules/english/content/types'

export const SITUATION_GROUPS: readonly { id: SituationGroup; title: string }[] = [
  { id: 'meet', title: 'Bắt chuyện' },
  { id: 'food', title: 'Ăn uống, mua sắm' },
  { id: 'travel', title: 'Đi lại' },
  { id: 'daily', title: 'Công việc, việc cần' },
]

/** Theo đúng thứ tự học: nhóm trước, trong nhóm thì bài dễ trước. */
export const SITUATIONS: readonly Situation[] = [
  meeting,
  repeat,
  weekend,
  coffee,
  restaurant,
  clothes,
  directions,
  ride,
  hotel,
  workHelp,
  phone,
  pharmacy,
]

export function findSituation(id: string): Situation | undefined {
  return SITUATIONS.find((situation) => situation.id === id)
}
