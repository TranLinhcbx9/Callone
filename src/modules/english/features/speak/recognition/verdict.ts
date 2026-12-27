import type { TurnAnswers } from '@/modules/english/features/speak/content/types'
import { judge, type Judgement } from '@/modules/english/features/speak/domain/meaning'

/**
 * So ý từ nhiều bản chữ máy nghe được. Máy hay nghe nhầm, nên một bản đúng ý là đủ, trừ khi bản chắc nhất nói ngược
 * lại; và chỉ kết luận lệch khi không bản nào đúng.
 */
export function judgeHeard(texts: readonly string[], answers: TurnAnswers): Judgement | null {
  const results = texts.flatMap((text) => judge(text, answers) ?? [])
  const first = results[0]
  if (!first) return null
  const matched = results.find((result) => result.verdict === 'match')
  if (first.verdict === 'no') return matched ? { verdict: 'unsure' } : first
  return matched ?? { verdict: 'unsure' }
}
