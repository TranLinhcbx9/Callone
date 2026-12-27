import { answers as clothes } from '@/modules/english/features/speak/content/answers/clothes'
import { answers as coffee } from '@/modules/english/features/speak/content/answers/coffee'
import { answers as directions } from '@/modules/english/features/speak/content/answers/directions'
import { answers as hotel } from '@/modules/english/features/speak/content/answers/hotel'
import { answers as meeting } from '@/modules/english/features/speak/content/answers/meeting'
import { answers as pharmacy } from '@/modules/english/features/speak/content/answers/pharmacy'
import { answers as phone } from '@/modules/english/features/speak/content/answers/phone'
import { answers as repeat } from '@/modules/english/features/speak/content/answers/repeat'
import { answers as restaurant } from '@/modules/english/features/speak/content/answers/restaurant'
import { answers as ride } from '@/modules/english/features/speak/content/answers/ride'
import { answers as weekend } from '@/modules/english/features/speak/content/answers/weekend'
import { answers as workHelp } from '@/modules/english/features/speak/content/answers/work-help'
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'

/** Id bài -> bộ đáp của từng lượt, theo đúng thứ tự lượt. */
export const ANSWERS: Readonly<Record<string, readonly TurnAnswers[]>> = {
  meeting,
  repeat,
  weekend,
  coffee,
  restaurant,
  clothes,
  directions,
  ride,
  hotel,
  'work-help': workHelp,
  phone,
  pharmacy,
}
