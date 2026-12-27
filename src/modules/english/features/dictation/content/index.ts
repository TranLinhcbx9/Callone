import { jobNerves } from '@/modules/english/features/dictation/content/scenes/job-nerves'
import { lastTrain } from '@/modules/english/features/dictation/content/scenes/last-train'
import { lostKeys } from '@/modules/english/features/dictation/content/scenes/lost-keys'
import { neighborDrums } from '@/modules/english/features/dictation/content/scenes/neighbor-drums'
import { nightShift } from '@/modules/english/features/dictation/content/scenes/night-shift'
import { plant } from '@/modules/english/features/dictation/content/scenes/plant'
import { surpriseParty } from '@/modules/english/features/dictation/content/scenes/surprise-party'
import { wrongCoffee } from '@/modules/english/features/dictation/content/scenes/wrong-coffee'
import type { Scene } from '@/modules/english/features/dictation/content/types'

export const SCENE_LEVELS = [
  { level: 1, title: 'Dễ' },
  { level: 2, title: 'Vừa' },
  { level: 3, title: 'Khó' },
] as const

export const SCENES: readonly Scene[] = [plant, lostKeys, wrongCoffee, jobNerves, neighborDrums, lastTrain, surpriseParty, nightShift]

export function findScene(id: string): Scene | undefined {
  return SCENES.find((scene) => scene.id === id)
}
