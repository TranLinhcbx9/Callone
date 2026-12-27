import { describe, expect, it } from 'vitest'
import type { Phrase } from '@/modules/english/content/types'
import { seededRandom } from '@/modules/english/domain/random'
import type { Mode } from '@/modules/english/domain/session'
import { isBuilt } from '@/modules/english/domain/tiles'
import type { LearningProgress, ProgressMap } from '@/modules/english/domain/types'
import {
  advance,
  answer,
  askKind,
  createPhraseSession,
  currentStep,
  endsRound,
  gradePhrase,
  sessionCount,
  summarizeRound,
  trayOf,
  type PhraseSession,
  type PhraseStep,
} from '@/modules/english/features/phrases/domain/phraseSession'
import { ALL_PHRASES } from '@/modules/english/features/phrases/content/library'
import { orderedPhrases } from '@/modules/english/features/phrases/domain/phraseToday'

const TODAY = '2026-12-27'

const phrase = (n: number): Phrase => ({ id: `core/${n}`, en: `I need number ${n}`, vi: `${n}`, cue: `${n}` })
const ALL = Array.from({ length: 30 }, (_, n) => phrase(n))
const learning = (patch: Partial<LearningProgress> = {}): LearningProgress => ({
  status: 'learning',
  box: 1,
  due: TODAY,
  since: '2026-12-01',
  ...patch,
})
const entries = (from: number, to: number, patch: Partial<LearningProgress> = {}): ProgressMap =>
  Object.fromEntries(ALL.slice(from, to).map((item) => [item.id, learning(patch)]))
const create = (progress: ProgressMap, mode: Mode = 'today') =>
  createPhraseSession({ ordered: ALL, progress, today: TODAY, mode, rng: seededRandom(7) })
const types = (session: PhraseSession) => session.queue.map((step) => step.type)
const asks = (session: PhraseSession) => session.queue.filter((step) => step.type === 'ask')

describe('dựng lượt ôn', () => {
  it('câu đến hạn, rồi giới thiệu câu mới, rồi hỏi câu mới bằng ghép câu', () => {
    const session = create(entries(0, 2))
    expect(types(session)).toEqual(['ask', 'ask', ...Array(5).fill('intro'), ...Array(5).fill('ask')])
    expect(session.fresh).toEqual(['core/2', 'core/3', 'core/4', 'core/5', 'core/6'])
    expect(asks(session).slice(2).map((step) => step.id).sort()).toEqual([...session.fresh].sort())
  })

  it('tối đa 15 câu đến hạn, lấy câu trễ nhất', () => {
    const progress = { ...entries(0, 20), ...entries(20, 21, { due: '2026-12-01' }) }
    const session = create(progress)
    const due = session.queue.slice(0, 15)
    expect(due[0]?.id).toBe('core/20')
    expect(session.queue[15]?.type).toBe('intro')
  })

  it('more thêm 5 câu mới dù hôm nay đã đủ', () => {
    const progress = entries(0, 5, { since: TODAY, due: '2026-12-28' })
    expect(create(progress).queue).toEqual([])
    expect(create(progress, 'more').fresh).toHaveLength(5)
  })

  it('practice lấy tối đa 10 câu đã học, mức thấp trước, không giới thiệu câu mới', () => {
    const progress: ProgressMap = {
      ...entries(0, 12, { box: 4, due: '2027-01-30' }),
      ...entries(12, 14, { box: 1, due: '2027-01-30' }),
      'core/20': { status: 'known', since: TODAY },
    }
    const session = create(progress, 'practice')
    expect(types(session)).toEqual(Array(10).fill('ask'))
    expect(session.queue.slice(0, 2).map((step) => step.id).sort()).toEqual(['core/12', 'core/13'])
    expect(session.queue.map((step) => step.id)).not.toContain('core/20')
  })
})

describe('dựng lượt từ dữ liệu đã lưu', () => {
  it('câu đến hạn ở mức 1, 2 là ghép câu, từ mức 3 là lật thẻ', () => {
    const progress = { ...entries(0, 1, { box: 1 }), ...entries(1, 2, { box: 2 }), ...entries(2, 3, { box: 3 }) }
    const kinds = Object.fromEntries(
      asks(create(progress))
        .slice(0, 3)
        .map((step) => [step.id, step.type === 'ask' && step.kind]),
    )
    expect(kinds).toEqual({ 'core/0': 'tiles', 'core/1': 'tiles', 'core/2': 'flip' })
  })

  it('đã lấy 3 câu mới hôm nay thì chỉ còn 2', () => {
    const session = create(entries(0, 3, { since: TODAY, due: '2026-12-28' }))
    expect(session.fresh).toEqual(['core/3', 'core/4'])
  })

  it('more vẫn ôn câu đến hạn trước khi thêm 5 câu mới', () => {
    const session = create(entries(0, 2), 'more')
    expect(session.queue.slice(0, 2).map((step) => step.id).sort()).toEqual(['core/0', 'core/1'])
    expect(session.fresh).toHaveLength(5)
  })

  it('id lạ không vào lượt nào và không chiếm hạn mức', () => {
    const progress = { 'ghost/due': learning({ box: 4, since: TODAY }) }
    for (const mode of ['today', 'more', 'practice'] as const) {
      expect(create(progress, mode).queue.map((step) => step.id)).not.toContain('ghost/due')
    }
    expect(create(progress).fresh).toHaveLength(5)
  })

  it('câu mới lấy từ bài hội thoại đã xong trước gói cứu cánh', () => {
    const talked = [phrase(100), phrase(101)]
    const ordered = orderedPhrases({
      situations: [{ id: 'done', phrases: talked }],
      core: ALL,
      talk: { done: { done: TODAY, best: 5, total: 5 } },
    })
    const session = createPhraseSession({ ordered, progress: {}, today: TODAY, mode: 'today', rng: seededRandom(1) })
    expect(session.fresh).toEqual(['core/100', 'core/101', 'core/0', 'core/1', 'core/2'])
  })
})

describe('kiểu hỏi', () => {
  it('câu mới, mức 1 và 2 là ghép câu', () => {
    expect([undefined, learning({ box: 1 }), learning({ box: 2 })].map(askKind)).toEqual(['tiles', 'tiles', 'tiles'])
  })

  it('mức 3 đến 6 là lật thẻ', () => {
    expect([3, 4, 5, 6].map((box) => askKind(learning({ box })))).toEqual(['flip', 'flip', 'flip', 'flip'])
  })

  it('lật thẻ chưa đạt thì hỏi lại bằng ghép câu', () => {
    const session = create({ ...entries(0, 5, { since: TODAY, due: '2026-12-28' }), ...entries(5, 6, { box: 3 }) })
    expect(currentStep(session)).toMatchObject({ kind: 'flip', retry: false })
    const next = answer(session, false)
    expect(currentStep(next)).toEqual({ type: 'ask', id: 'core/5', kind: 'tiles', retry: true })
  })
})

describe('chấm', () => {
  const step: PhraseStep = { type: 'ask', id: 'core/0', kind: 'tiles', retry: false }

  it('chỉ lần chấm đầu đổi lịch, id lạ giữ nguyên', () => {
    const map: ProgressMap = { 'ghost/one': learning() }
    const first = gradePhrase(map, step, false, 'today', TODAY)
    expect(first['core/0']).toMatchObject({ box: 1, since: TODAY })
    expect(first['ghost/one']).toBe(map['ghost/one'])
    expect(gradePhrase(first, { ...step, retry: true }, true, 'today', TODAY)).toBe(first)
    expect(gradePhrase(first, { type: 'intro', id: 'core/1' }, true, 'today', TODAY)).toBe(first)
  })

  it('practice không nâng mức, sai thì về mức 1', () => {
    const map: ProgressMap = { 'core/0': learning({ box: 2, due: '2027-01-30' }) }
    expect(gradePhrase(map, step, true, 'practice', TODAY)['core/0']).toEqual(map['core/0'])
    expect(gradePhrase(map, step, false, 'practice', TODAY)['core/0']).toMatchObject({ box: 1 })
  })
})

describe('đi hết lượt', () => {
  it('đếm câu, ghi nhận câu cuối và tổng kết theo lần đầu', () => {
    let session = create(entries(0, 2, { since: TODAY }))
    // Đã lấy 2 câu mới hôm nay: 2 câu đến hạn, 3 câu mới.
    expect(sessionCount(session)).toEqual({ done: 0, total: 5 })
    session = answer(session, false)
    session = answer(session, true)
    expect(sessionCount(session)).toEqual({ done: 1, total: 5 })
    expect(endsRound(session, true)).toBe(false)
    expect(answer(session, true)).toBe(session)
    while (currentStep(session)?.type === 'intro') session = advance(session)
    while (session.position < session.queue.length - 1) session = answer(session, true)
    expect(advance(session)).toBe(session)
    expect(endsRound(session, false)).toBe(false)
    expect(endsRound(session, true)).toBe(true)
    session = answer(session, true)
    expect(currentStep(session)).toBeNull()
    expect(sessionCount(session)).toEqual({ done: 5, total: 5 })
    expect(summarizeRound(session)).toMatchObject({ total: 5, correct: 4, fresh: 3 })
    expect(summarizeRound(session).missed).toHaveLength(1)
  })
})

describe('khay mảnh', () => {
  it('không câu nào đang phát hành bị xếp sẵn đúng', () => {
    const given = ALL_PHRASES.filter((item) =>
      Array.from({ length: 50 }, (_, seed) => trayOf(item, seededRandom(seed))).some((tray) =>
        isBuilt(tray, item.en, item.orders),
      ),
    )
    expect(given.map((item) => item.id)).toEqual([])
  })

  it('không xếp sẵn một thứ tự được chấm đúng', () => {
    const item: Phrase = { id: 'core/x', en: 'Sorry, one moment please', orders: ['One moment please, sorry'], vi: 'x', cue: 'x' }
    for (let seed = 0; seed < 200; seed++) {
      expect(isBuilt(trayOf(item, seededRandom(seed)), item.en, item.orders)).toBe(false)
    }
  })
})
