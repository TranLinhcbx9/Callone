import { describe, expect, test } from 'vitest'
import {
  advance,
  answer,
  applyAnswer,
  createSession,
  currentStep,
  sessionCount,
  skipKnown,
  summarize,
  type Mode,
  type Session,
  type Step,
} from '@/modules/english/domain/session'
import { seededRandom } from '@/modules/english/domain/testing/seededRandom'
import { DEFAULT_SETTINGS, type ProgressMap, type Word } from '@/modules/english/domain/types'
import { addDaysIso } from '@/shared/lib/date'

const TODAY = '2026-12-27'

const word = (id: string): Word => ({ id, en: id, vi: `nghĩa ${id}`, topicId: 't1' })
const many = (prefix: string, count: number) => Array.from({ length: count }, (_, i) => word(`${prefix}${i}`))
const learning = (box: number, due: string, since = '2026-12-01') => ({ status: 'learning', box, due, since }) as const

function make(words: Word[], progress: ProgressMap = {}, mode: Mode = 'today', canSpeak = true): Session {
  return createSession({ words, progress, settings: DEFAULT_SETTINGS, today: TODAY, mode, canSpeak, rng: seededRandom(1) })
}

const describeStep = (step: Step) => (step.type === 'intro' ? `intro ${step.wordId}` : `${step.kind} ${step.wordId}`)
const introIds = (session: Session) => session.queue.flatMap((step) => (step.type === 'intro' ? [step.wordId] : []))
const quizIds = (session: Session) => session.queue.flatMap((step) => (step.type === 'quiz' ? [step.wordId] : []))

/** Trả lời đúng hết tới cuối bài. */
function finish(session: Session): Session {
  let next = session
  for (let step = currentStep(next); step; step = currentStep(next)) {
    next = step.type === 'intro' ? advance(next) : answer(next, true)
  }
  return next
}

describe('dựng bài học', () => {
  test('ôn trước, rồi giới thiệu 5 từ mới, rồi hỏi 5 từ đó bằng câu chọn nghĩa', () => {
    const words = [word('old'), word('older'), ...many('n', 8)]
    const session = make(words, { old: learning(4, TODAY), older: learning(2, '2026-12-20') })
    expect(session.queue.slice(0, 7).map(describeStep)).toEqual([
      'word older',
      'type old',
      'intro n0',
      'intro n1',
      'intro n2',
      'intro n3',
      'intro n4',
    ])
    const asked = session.queue.slice(7)
    expect(asked.map((step) => (step.type === 'quiz' ? step.kind : step.type))).toEqual(Array(5).fill('meaning'))
    expect(asked.map((step) => step.wordId).sort()).toEqual(['n0', 'n1', 'n2', 'n3', 'n4'])
  })

  test('tối đa 30 từ ôn một bài, lấy những từ trễ nhất', () => {
    const words = many('d', 35)
    const progress = Object.fromEntries(words.map((w, i) => [w.id, learning(2, addDaysIso(TODAY, -i))]))
    const session = make(words, progress)
    expect(session.queue).toHaveLength(30)
    expect(quizIds(session)).not.toContain('d0')
    expect(quizIds(session)).toContain('d34')
  })

  test('đã lấy đủ từ mới trong ngày thì thôi; "học thêm" lấy thêm 5', () => {
    const words = many('n', 20)
    const progress = Object.fromEntries(words.slice(0, 5).map((w) => [w.id, learning(1, '2026-12-28', TODAY)]))
    expect(make(words, progress).queue).toEqual([])
    expect(introIds(make(words, progress, 'more'))).toEqual(['n5', 'n6', 'n7', 'n8', 'n9'])
  })

  test('ôn lại chỉ hỏi từ đã học, tối đa 15, không có thẻ giới thiệu', () => {
    const words = many('p', 30)
    const progress = Object.fromEntries(words.slice(0, 20).map((w) => [w.id, learning(3, '2027-01-05')]))
    const session = make(words, progress, 'practice')
    expect(introIds(session)).toEqual([])
    expect(quizIds(session)).toHaveLength(15)
  })

  test('máy không đọc được tiếng thì không có câu nghe', () => {
    const session = make([word('a')], { a: learning(3, TODAY) }, 'today', false)
    expect(session.queue.map(describeStep)).toEqual(['meaning a'])
  })

  test('không còn gì để học thì bài trống', () => {
    expect(currentStep(make([word('a')], { a: learning(2, '2026-12-30') }))).toBeNull()
  })
})

describe('đi qua bài học', () => {
  test('trả lời sai thì câu đó quay lại cuối bài, chỉ lần đầu được ghi kết quả', () => {
    let session = make([word('a'), word('b')], { a: learning(1, TODAY), b: learning(1, TODAY) })
    const first = currentStep(session)!.wordId
    session = answer(session, false)
    expect(session.queue).toHaveLength(3)
    expect(session.queue[2]).toMatchObject({ type: 'quiz', wordId: first, retry: true })
    session = finish(session)
    expect(summarize(session)).toEqual({ total: 2, correct: 1, fresh: 0, missed: [first] })
  })

  test('đếm tiến độ theo số từ: từ sai chưa tính là xong', () => {
    let session = make([word('a'), word('b')], { a: learning(1, TODAY), b: learning(1, TODAY) })
    expect(sessionCount(session)).toEqual({ done: 0, total: 2 })
    session = answer(session, false)
    expect(sessionCount(session)).toEqual({ done: 0, total: 2 })
    session = answer(session, true)
    expect(sessionCount(session)).toEqual({ done: 1, total: 2 })
  })

  test('"Biết rồi" bỏ từ đó và thế từ kế tiếp vào ngay', () => {
    let session = make(many('n', 8))
    session = skipKnown(session)
    expect(currentStep(session)).toEqual({ type: 'intro', wordId: 'n5' })
    expect(introIds(session)).toEqual(['n5', 'n1', 'n2', 'n3', 'n4'])
    expect(quizIds(session).sort()).toEqual(['n1', 'n2', 'n3', 'n4', 'n5'])
    expect(summarize(finish(session))).toMatchObject({ total: 5, fresh: 5 })
  })

  test('hết từ dự phòng thì "Biết rồi" chỉ bỏ từ', () => {
    const session = skipKnown(make([word('a')]))
    expect(session.queue).toEqual([])
    expect(currentStep(session)).toBeNull()
  })

  test('lệnh sai loại thẻ thì không làm gì', () => {
    const session = make([word('a')])
    expect(answer(session, true)).toBe(session)
    const asking = advance(session)
    expect(advance(asking)).toBe(asking)
    expect(skipKnown(asking)).toBe(asking)
  })
})

describe('ghi kết quả', () => {
  test('từ mới vào mức 1, từ đến hạn lên hoặc xuống mức', () => {
    expect(applyAnswer(undefined, false, 'today', TODAY)).toEqual({ status: 'learning', box: 1, due: '2026-12-28', since: TODAY })
    expect(applyAnswer(learning(2, TODAY), true, 'today', TODAY)).toMatchObject({ box: 3 })
    expect(applyAnswer(learning(2, TODAY), false, 'more', TODAY)).toMatchObject({ box: 1 })
  })

  test('ôn lại hoặc từ chưa tới hạn (đã trả lời ở tab khác) thì đúng không nâng mức', () => {
    const later = learning(2, '2026-12-30')
    expect(applyAnswer(later, true, 'today', TODAY)).toBe(later)
    expect(applyAnswer(learning(2, TODAY), true, 'practice', TODAY)).toMatchObject({ box: 2 })
  })
})
