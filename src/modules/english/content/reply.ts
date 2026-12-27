import type { ReplySet } from '@/modules/english/content/types'

export interface Choice {
  en: string
  correct: boolean
  why?: string
}

/** Ba lựa chọn đã xáo. Cùng rng thì cùng thứ tự, nên vẽ lại không xáo lại. */
export function choicesOf(set: ReplySet, rng: () => number): Choice[] {
  const choices: Choice[] = [
    { en: set.reply.en, correct: true },
    ...set.wrong.map(({ en, why }) => ({ en, correct: false, why })),
  ]
  for (let i = choices.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[choices[i], choices[j]] = [choices[j]!, choices[i]!]
  }
  return choices
}
