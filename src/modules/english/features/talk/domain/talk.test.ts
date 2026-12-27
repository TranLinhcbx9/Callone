import { describe, expect, it } from 'vitest'
import { choicesOf, type Choice } from '@/modules/english/content/reply'
import { SITUATIONS } from '@/modules/english/content/situations'
import type { Situation, Turn } from '@/modules/english/content/types'
import { seededRandom } from '@/modules/english/domain/random'
import { chatItems, nextSituation, nextTurn, pick, score, startTalk } from '@/modules/english/features/talk/domain/talk'

const right: Choice = { en: 'Right.', correct: true }
const wrong: Choice = { en: 'Wrong.', correct: false, why: 'Sai.' }

describe('chọn câu đáp', () => {
  it('bắt đầu ở lượt đầu, chưa chọn gì', () => {
    expect(startTalk()).toEqual({ turn: 0, wrongPicked: [], solved: false, firstTry: [] })
  })

  it('chọn sai thì ghi nhận, bấm lại câu sai đó không đổi gì', () => {
    const state = pick(startTalk(), wrong)
    expect(state).toMatchObject({ wrongPicked: ['Wrong.'], solved: false, firstTry: [false] })
    expect(pick(state, wrong)).toBe(state)
  })

  it('lần chọn đầu quyết định điểm', () => {
    expect(score(pick(pick(startTalk(), wrong), right))).toEqual({ correct: 0, total: 1 })
    expect(score(pick(startTalk(), right))).toEqual({ correct: 1, total: 1 })
  })

  it('đã đúng rồi thì bấm thêm không đổi gì', () => {
    const state = pick(startTalk(), right)
    expect(pick(state, wrong)).toBe(state)
    expect(pick(state, right)).toBe(state)
  })

  it('chỉ sang lượt khi đã đáp đúng', () => {
    const asking = pick(startTalk(), wrong)
    expect(nextTurn(asking)).toBe(asking)
    expect(nextTurn(pick(asking, right))).toEqual({ turn: 1, wrongPicked: [], solved: false, firstTry: [false] })
  })

  it('không sửa trạng thái cũ, vì React so theo tham chiếu', () => {
    const state = pick(startTalk(), wrong)
    const copy = structuredClone(state)
    nextTurn(pick(state, right))
    expect(state).toEqual(copy)
  })

  it('cộng điểm qua nhiều lượt', () => {
    let state = nextTurn(pick(startTalk(), right))
    state = nextTurn(pick(pick(state, wrong), right))
    state = pick(state, right)
    expect(score(state)).toEqual({ correct: 2, total: 3 })
  })
})

describe('bài nên học tiếp', () => {
  const all = ['a', 'b', 'c'].map((id) => ({ id }) as Situation)
  const result = { done: '2026-12-27', best: 5, total: 5 }

  it('là bài đầu tiên chưa xong theo thứ tự', () => {
    expect(nextSituation(all, {})?.id).toBe('a')
    expect(nextSituation(all, { a: result, c: result })?.id).toBe('b')
  })

  it('xong hết thì không còn, id lạ bị bỏ qua', () => {
    expect(nextSituation(all, { a: result, b: result, c: result })).toBeNull()
    expect(nextSituation(all, { la: result })?.id).toBe('a')
  })
})

describe('bong bóng chat', () => {
  const line = (en: string) => ({ en, vi: en })
  const turn = (partner: string | null, reply: string) =>
    ({ ...(partner ? { partner: line(partner) } : {}), reply: line(reply) }) as Turn
  const situation = { turns: [turn(null, 'Excuse me.'), turn('Yes?', 'Thanks.')], closing: line('Bye.') }
  const ids = (turnIndex: number, answered: boolean) => chatItems(situation, turnIndex, answered).map((item) => item.id)

  it('lượt đầu không có người kia mở lời', () => {
    expect(ids(0, false)).toEqual([])
    expect(ids(0, true)).toEqual(['you-0'])
  })

  it('câu đáp chỉ hiện khi đã trả lời, câu kết chỉ sau lượt cuối', () => {
    expect(ids(1, false)).toEqual(['you-0', 'them-1'])
    expect(ids(1, true)).toEqual(['you-0', 'them-1', 'you-1', 'closing'])
  })

  it('không có câu kết thì dừng ở câu đáp', () => {
    expect(chatItems({ turns: situation.turns }, 1, true).at(-1)?.id).toBe('you-1')
  })
})

describe('đi trọn từng bài đang có', () => {
  it.each(SITUATIONS.map((situation) => [situation.id, situation] as const))('%s', (_id, situation) => {
    const { turns, closing } = situation
    let state = startTalk()
    turns.forEach((turn, index) => {
      // Ba lựa chọn đã xáo: chọn hết câu sai trước rồi mới tới câu đúng.
      const choices = choicesOf(turn, seededRandom(index + 1))
      for (const choice of choices.filter((item) => !item.correct)) state = pick(state, choice)
      expect(state).toMatchObject({ solved: false })
      expect(state.wrongPicked).toHaveLength(2)
      state = pick(state, choices.find((item) => item.correct)!)
      expect(state.solved).toBe(true)
      if (index < turns.length - 1) state = nextTurn(state)
    })
    expect(score(state)).toEqual({ correct: 0, total: turns.length })

    const items = chatItems(situation, state.turn, true)
    const partners = turns.filter((turn) => turn.partner).length
    expect(items).toHaveLength(turns.length + partners + (closing ? 1 : 0))
    expect(new Set(items.map((item) => item.id)).size).toBe(items.length)
  })
})
