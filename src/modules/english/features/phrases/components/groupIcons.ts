import { LifeBuoyIcon, type LucideIcon } from 'lucide-react'
import { SITUATION_ICONS } from '@/modules/english/components/situationIcons'
import type { SituationIcon } from '@/modules/english/content/types'

/** Icon của từng nhóm câu: gói cứu cánh, rồi đúng icon của bài hội thoại. */
export const GROUP_ICONS: Record<SituationIcon | 'core', LucideIcon> = { ...SITUATION_ICONS, core: LifeBuoyIcon }
