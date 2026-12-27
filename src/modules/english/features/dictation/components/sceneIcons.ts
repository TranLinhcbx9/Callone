import { BriefcaseIcon, CoffeeIcon, DrumIcon, GiftIcon, KeyRoundIcon, MoonStarIcon, SproutIcon, TrainFrontIcon, type LucideIcon } from 'lucide-react'
import type { SceneIcon } from '@/modules/english/features/dictation/content/types'

export const SCENE_ICONS: Record<SceneIcon, LucideIcon> = {
  plant: SproutIcon,
  key: KeyRoundIcon,
  coffee: CoffeeIcon,
  briefcase: BriefcaseIcon,
  drum: DrumIcon,
  train: TrainFrontIcon,
  gift: GiftIcon,
  moon: MoonStarIcon,
}
