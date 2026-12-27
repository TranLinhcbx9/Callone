import {
  BedIcon,
  BriefcaseIcon,
  CarIcon,
  CloudIcon,
  CoffeeIcon,
  EarIcon,
  HandshakeIcon,
  HeartPulseIcon,
  MapIcon,
  PhoneIcon,
  ShoppingBagIcon,
  UtensilsIcon,
  type LucideIcon,
} from 'lucide-react'
import type { SituationIcon } from '@/modules/english/content/types'

export const SITUATION_ICONS: Record<SituationIcon, LucideIcon> = {
  handshake: HandshakeIcon,
  ear: EarIcon,
  cloud: CloudIcon,
  coffee: CoffeeIcon,
  utensils: UtensilsIcon,
  bag: ShoppingBagIcon,
  map: MapIcon,
  car: CarIcon,
  bed: BedIcon,
  briefcase: BriefcaseIcon,
  phone: PhoneIcon,
  health: HeartPulseIcon,
}
