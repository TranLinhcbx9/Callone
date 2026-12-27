/** Mọi mẫu câu ở một chỗ: gói câu cứu cánh và câu của các tình huống hội thoại. */
import { SITUATIONS } from '@/modules/english/content/situations'
import type { Phrase, SituationIcon } from '@/modules/english/content/types'
import { CORE_PHRASES, CORE_SECTIONS } from '@/modules/english/features/phrases/content/core'
import type { PhraseSources } from '@/modules/english/features/phrases/domain/phraseToday'

export interface PhraseGroup {
  id: string
  title: string
  icon: SituationIcon | 'core'
  hue: number
  /** Gói cứu cánh chia mục có tên, mỗi tình huống là một mục không tên. */
  sections: readonly { title?: string; phrases: readonly Phrase[] }[]
  phrases: readonly Phrase[]
}

export const PHRASE_GROUPS: readonly PhraseGroup[] = [
  { id: 'core', title: 'Câu cứu cánh', icon: 'core', hue: 262, sections: CORE_SECTIONS, phrases: CORE_PHRASES },
  ...SITUATIONS.map(({ id, title, icon, hue, phrases }) => ({
    id,
    title,
    icon,
    hue,
    sections: [{ phrases }],
    phrases,
  })),
]

export const ALL_PHRASES: readonly Phrase[] = PHRASE_GROUPS.flatMap((group) => group.phrases)

export const PHRASE_BY_ID: ReadonlyMap<string, Phrase> = new Map(ALL_PHRASES.map((phrase) => [phrase.id, phrase]))

/** Nhóm của từng câu, để thẻ mang icon và màu của nhóm. */
export const GROUP_BY_PHRASE: ReadonlyMap<string, PhraseGroup> = new Map(
  PHRASE_GROUPS.flatMap((group) => group.phrases.map((phrase) => [phrase.id, group] as const)),
)

export const SOURCES: Omit<PhraseSources, 'talk'> = { situations: SITUATIONS, core: CORE_PHRASES }
