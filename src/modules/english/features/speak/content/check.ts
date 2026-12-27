/** Kiểm bộ đáp soạn tay, chỉ test dùng. Mảng rỗng là đạt. */
import { problemsOfEnglish } from '@/modules/english/content/check'
import type { Situation } from '@/modules/english/content/types'
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'
import { judge, tokensOf } from '@/modules/english/features/speak/domain/meaning'

const VIETNAMESE = /[à-ỹđ]/i

const plain = (text: string) =>
  tokensOf(text)
    .filter((token) => token !== '|')
    .join(' ')

export function problemsOfAnswers(situation: Situation, answers: readonly TurnAnswers[]): string[] {
  const { turns, phrases, id } = situation
  if (answers.length !== turns.length) return [`${id}: có ${answers.length} bộ đáp cho ${turns.length} lượt`]

  return turns.flatMap((turn, index) => {
    const set = answers[index]!
    const problems: string[] = []
    const fail = (message: string) => problems.push(`${id} lượt ${index + 1}: ${message}`)

    if (set.reply !== turn.reply.en) fail(`reply không khớp: ${set.reply}`)
    if (set.accept.length < 3 || set.accept.length > 5) fail(`cần 3 đến 5 cách nói khác, đang có ${set.accept.length}`)
    if (new Set([set.reply, ...set.accept].map(plain)).size !== set.accept.length + 1) fail('cách nói trùng nhau')
    for (const accept of set.accept) for (const problem of problemsOfEnglish(accept)) fail(problem)

    const wrong = set.wrong ?? []
    const patterns = [...set.ideas.flat(), ...wrong.map((item) => item.pattern), ...(set.doubt ?? []), ...(set.ignore ?? [])]
    for (const pattern of patterns) {
      for (const word of pattern.split(/[ |]/)) {
        if (tokensOf(word).join(' ') !== word) fail(`mẫu chưa thường hóa: ${pattern}`)
      }
    }
    for (const { pattern, why } of wrong) if (!VIETNAMESE.test(why)) fail(`why phải là tiếng Việt: ${pattern}`)

    // Mẫu câu cùng chữ với câu đáp: cách nói khác của nó cũng phải được nhận.
    const same = phrases
      .filter((phrase) => plain(phrase.en) === plain(turn.reply.en))
      .flatMap((phrase) => [...(phrase.alt ?? []), ...(phrase.orders ?? [])])
    for (const sentence of new Set([set.reply, ...set.accept, ...same])) {
      const expanded = tokensOf(sentence)
        .map((token) => (token === '|' ? ',' : token))
        .join(' ')
      for (const variant of [sentence, `um, ${sentence}`, expanded]) {
        const verdict = judge(variant, set, { exact: false })?.verdict
        if (verdict !== 'match') fail(`phải ra match khi bỏ bước so nguyên văn: "${variant}" ra ${verdict}`)
      }
    }
    return problems
  })
}
