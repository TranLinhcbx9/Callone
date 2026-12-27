import { describe, expect, it } from 'vitest'
import { findSituation } from '@/modules/english/content/situations'
import {
  countsAsDone,
  initialState,
  reduce,
  type ConversationEvent,
  type ConversationState,
} from '@/modules/english/features/speak/domain/conversation'

const coffee = findSituation('coffee')!.turns
const directions = findSituation('directions')!.turns

/** Sự kiện cần attempt thì tự lấy attempt hiện tại. */
type Short = ConversationEvent extends infer E ? (E extends { attempt: number } ? Omit<E, 'attempt'> : E) : never

function send(state: ConversationState, event: Short, turns = coffee): ConversationState {
  const full = ['granted', 'denied', 'partnerDone', 'firstFrame', 'recorded', 'silent', 'lost', 'closingDone'].includes(
    event.type,
  )
    ? { ...event, attempt: state.attempt }
    : event
  return reduce(state, full as ConversationEvent, turns)
}

const play = (state: ConversationState, events: Short[], turns = coffee) =>
  events.reduce((current, event) => send(current, event, turns), state)

const started = (stepwise = false, turns = coffee) =>
  play(initialState(turns.length, stepwise), [{ type: 'start', stepwise }, { type: 'granted' }], turns)

const SPEAK: Short[] = [{ type: 'partnerDone' }, { type: 'firstFrame' }]
const TURN: Short[] = [...SPEAK, { type: 'recorded' }]
const fullRun = () => play(started(), Array.from({ length: 6 }, () => TURN).flat())
const review = () => send(fullRun(), { type: 'closingDone' })

const recording = () => play(started(), SPEAK)
const phaseOf = (state: ConversationState) => ('turn' in state.phase ? `${state.phase.kind}:${state.phase.turn}` : state.phase.kind)

describe('luồng chính', () => {
  it('đủ 6 lượt, câu kết rồi màn nghe lại', () => {
    const closing = fullRun()
    expect(closing.phase).toEqual({ kind: 'closing' })
    expect(closing.results).toEqual(Array(6).fill('recorded'))
    expect(review().phase).toEqual({ kind: 'review' })
  })

  it('không có câu kết thì tới thẳng màn nghe lại', () => {
    let state = play(started(), Array.from({ length: 5 }, () => TURN).flat())
    state = play(state, SPEAK)
    expect(reduce(state, { type: 'recorded', attempt: state.attempt }, coffee, false).phase.kind).toBe('review')
  })

  it('lượt đầu không có câu của người kia thì mở micro ngay', () => {
    expect(phaseOf(started(false, directions))).toBe('opening:0')
  })

  it('dừng từng lượt: check rồi tự chấm mới đi tiếp', () => {
    const check = play(started(true), TURN)
    expect(phaseOf(check)).toBe('check:0')
    expect(send(check, { type: 'rate', turn: 3, good: true })).toBe(check)
    const next = send(check, { type: 'rate', turn: 0, good: false })
    expect(phaseOf(next)).toBe('partner:1')
    expect(next.ratings[0]).toBe(false)
  })

  it('opening sang recording không đổi attempt, sự kiện mang mã cũ bị bỏ', () => {
    const opening = play(started(), [{ type: 'partnerDone' }])
    const state = send(opening, { type: 'firstFrame' })
    expect(state.attempt).toBe(opening.attempt)
    expect(reduce(state, { type: 'recorded', attempt: state.attempt - 1 }, coffee)).toBe(state)
    expect(reduce(opening, { type: 'partnerDone', attempt: opening.attempt }, coffee)).toBe(opening)
  })
})

describe('xin quyền', () => {
  const asking = () => send(initialState(6, false), { type: 'start', stepwise: true })

  it('được phép, bị từ chối, hủy', () => {
    expect(asking().stepwise).toBe(true)
    expect(phaseOf(send(asking(), { type: 'granted' }))).toBe('partner:0')
    const denied = send(asking(), { type: 'denied', problem: 'blocked' })
    expect(denied.phase).toEqual({ kind: 'problem', turn: 0, problem: 'blocked' })
    expect(send(denied, { type: 'retry' }).phase.kind).toBe('asking')
    expect(send(asking(), { type: 'cancelAsk' }).phase.kind).toBe('intro')
  })

  it('không ghi âm khi chưa được phép không bỏ mất câu đầu của máy', () => {
    const denied = send(asking(), { type: 'denied', problem: 'blocked' })
    for (const state of [initialState(6, false), asking(), denied]) {
      const next = send(state, { type: 'noMic' })
      expect(phaseOf(next)).toBe('partner:0')
      expect(next.withMic).toBe(false)
    }
    expect(send(initialState(6, false), { type: 'noMic', stepwise: true }).stepwise).toBe(true)
  })
})

describe('nói lại, bỏ qua', () => {
  it('nói lại câu vừa rồi khi máy đang nói và ở câu kết; bản cũ không mất', () => {
    const second = play(started(), TURN)
    expect(phaseOf(send(second, { type: 'previous' }))).toBe('opening:0')
    expect(phaseOf(send(fullRun(), { type: 'previous' }))).toBe('opening:5')
    expect(send(started(), { type: 'previous' }).phase.kind).toBe('partner')
    const skipped = play(second, [{ type: 'previous' }, { type: 'skip' }])
    expect(skipped.results[0]).toBe('recorded')
  })

  it('nghe lại câu của máy khi đang ghi; lượt không có câu của máy thì bỏ qua', () => {
    expect(phaseOf(send(recording(), { type: 'replayPartner' }))).toBe('partner:0')
    const first = send(started(false, directions), { type: 'firstFrame' }, directions)
    expect(send(first, { type: 'replayPartner' }, directions)).toBe(first)
  })

  it('ghi lại từ đầu, im lặng, bỏ qua lượt', () => {
    expect(phaseOf(send(recording(), { type: 'retake' }))).toBe('opening:0')
    const silent = send(recording(), { type: 'silent' })
    expect(phaseOf(silent)).toBe('silent:0')
    expect(phaseOf(send(silent, { type: 'retake' }))).toBe('opening:0')
    const skipped = send(silent, { type: 'skip' })
    expect(phaseOf(skipped)).toBe('partner:1')
    expect(skipped.results[0]).toBe('skipped')
  })

  it('bản ghi mới xóa tự chấm của lượt', () => {
    let state = send(review(), { type: 'rate', turn: 2, good: true })
    expect(send(state, { type: 'rate', turn: 2, good: true })).toBe(state)
    state = play(state, [{ type: 'reRecord', turn: 2 }, { type: 'firstFrame' }, { type: 'recorded' }])
    expect(state.ratings[2]).toBeNull()
    expect(state.phase.kind).toBe('review')
  })
})

describe('micro hỏng và trang bị ẩn', () => {
  it('lost: bị ngắt thì tạm dừng, còn lại là màn lỗi; thử lại mở micro lượt đó', () => {
    expect(phaseOf(send(recording(), { type: 'lost', reason: 'interrupted' }))).toBe('paused:0')
    const problem = send(recording(), { type: 'lost', reason: 'busy' })
    expect(problem.phase).toEqual({ kind: 'problem', turn: 0, problem: 'busy' })
    expect(phaseOf(send(problem, { type: 'retry' }))).toBe('opening:0')
  })

  it('hidden: chỉ khi máy đang nói hoặc micro đang mở', () => {
    const states: [ConversationState, string][] = [
      [started(), 'paused:0'],
      [play(started(), [{ type: 'partnerDone' }]), 'paused:0'],
      [recording(), 'paused:0'],
      [fullRun(), 'paused:6'],
    ]
    for (const [state, expected] of states) expect(phaseOf(send(state, { type: 'hidden' }))).toBe(expected)
    for (const state of [
      initialState(6, false),
      send(initialState(6, false), { type: 'start', stepwise: false }),
      play(started(true), TURN),
      send(recording(), { type: 'silent' }),
      send(recording(), { type: 'lost', reason: 'busy' }),
      review(),
    ]) {
      expect(send(state, { type: 'hidden' })).toBe(state)
    }
  })

  it('tiếp tục chạy lại lượt đang đứng', () => {
    expect(phaseOf(play(recording(), [{ type: 'hidden' }, { type: 'resume' }]))).toBe('partner:0')
    expect(play(fullRun(), [{ type: 'hidden' }, { type: 'resume' }]).phase.kind).toBe('closing')
  })

  it('không ghi âm giữ nguyên lượt đang đứng', () => {
    const muted = send(recording(), { type: 'noMic' })
    expect(phaseOf(muted)).toBe('recording:0')
    expect(muted.attempt).toBeGreaterThan(recording().attempt)
    expect(phaseOf(play(started(), [{ type: 'partnerDone' }, { type: 'noMic' }]))).toBe('recording:0')
    expect(phaseOf(play(recording(), [{ type: 'silent' }, { type: 'noMic' }]))).toBe('recording:0')
    expect(phaseOf(play(recording(), [{ type: 'lost', reason: 'busy' }, { type: 'noMic' }]))).toBe('recording:0')
    for (const state of [started(), play(started(true), TURN), fullRun(), send(recording(), { type: 'hidden' })]) {
      const next = send(state, { type: 'noMic' })
      expect(next.phase).toBe(state.phase)
      expect(next.attempt).toBe(state.attempt)
      expect(next.withMic).toBe(false)
    }
    expect(send(review(), { type: 'noMic' }).withMic).toBe(true)
  })

  it('không ghi âm: lượt ghi là "said"', () => {
    const state = play(send(initialState(6, false), { type: 'noMic' }), [{ type: 'partnerDone' }, { type: 'recorded' }])
    expect(state.results[0]).toBe('said')
    expect(phaseOf(state)).toBe('partner:1')
  })
})

describe('ghi lại từ màn nghe lại', () => {
  const retaking = () => send(review(), { type: 'reRecord', turn: 3 })

  it('chỉ thay lượt đó rồi về', () => {
    expect(phaseOf(retaking())).toBe('opening:3')
    for (const events of [
      [{ type: 'skip' }],
      [{ type: 'firstFrame' }, { type: 'recorded' }],
      [{ type: 'backToReview' }],
      [{ type: 'noMic' }],
    ] satisfies Short[][]) {
      const state = play(retaking(), events)
      expect(state.phase.kind).toBe('review')
      expect(state.returnTo).toBeNull()
      expect(state.results[3]).toBe('recorded')
      expect(state.withMic).toBe(true)
    }
  })

  it('tiếp tục sau khi tạm dừng thì mở micro, không nói câu máy', () => {
    expect(phaseOf(play(retaking(), [{ type: 'hidden' }, { type: 'resume' }]))).toBe('opening:3')
  })

  it('nói lại từ đầu về màn mở đầu, attempt đi tiếp', () => {
    const state = send(review(), { type: 'restart' })
    expect(state.phase.kind).toBe('intro')
    expect(state.results).toEqual(Array(6).fill(null))
    expect(state.attempt).toBeGreaterThan(review().attempt)
  })
})

describe('countsAsDone', () => {
  it('bỏ qua đúng nửa vẫn tính, quá nửa thì không', () => {
    expect(countsAsDone(['skipped', 'skipped', 'skipped', 'said', 'recorded', 'recorded'])).toBe(true)
    expect(countsAsDone(['skipped', 'skipped', 'skipped', 'skipped', 'said', 'said'])).toBe(false)
  })
})

describe('các hàng còn lại của bảng sự kiện', () => {
  const stepRun = () =>
    play(started(true), Array.from({ length: 6 }, (_, turn) => [...TURN, { type: 'rate', turn, good: true }] as Short[]).flat())

  it('dừng từng lượt đủ 6 lượt: tự chấm lượt cuối thì sang câu kết', () => {
    const state = stepRun()
    expect(state.phase.kind).toBe('closing')
    expect(state.ratings).toEqual(Array(6).fill(true))
  })

  it('bỏ qua lượt khi micro đang mở hoặc lượt cuối; máy đang nói thì không bỏ qua được', () => {
    expect(phaseOf(play(started(), [{ type: 'partnerDone' }, { type: 'skip' }]))).toBe('partner:1')
    expect(play(started(), Array.from({ length: 6 }, () => [...SPEAK, { type: 'skip' }] as Short[]).flat()).phase.kind).toBe(
      'closing',
    )
    const partner = started()
    expect(send(partner, { type: 'skip' })).toBe(partner)
  })

  it('sự kiện không hợp trạng thái trả đúng tham chiếu', () => {
    const intro = initialState(6, false)
    for (const event of [{ type: 'cancelAsk' }, { type: 'retry' }, { type: 'resume' }, { type: 'restart' }] as Short[]) {
      expect(send(intro, event), event.type).toBe(intro)
    }
    for (const event of [{ type: 'reRecord', turn: 0 }, { type: 'backToReview' }, { type: 'restart' }] as Short[]) {
      expect(send(recording(), event).phase.kind, event.type).toBe('recording')
    }
    const state = review()
    for (const event of [{ type: 'skip' }, { type: 'retake' }, { type: 'previous' }, { type: 'resume' }] as Short[]) {
      expect(send(state, event), event.type).toBe(state)
    }
  })

  it('không ghi âm ở câu kết, rồi nói lại câu cuối thì không mở micro', () => {
    const state = play(fullRun(), [{ type: 'noMic' }, { type: 'previous' }])
    expect(phaseOf(state)).toBe('recording:5')
    // Bản đã ghi của lượt vẫn còn dù lần này chỉ nói miệng.
    expect(send(state, { type: 'recorded' }).results[5]).toBe('recorded')
  })

  it('không ghi âm từ màn lỗi giữa bài giữ nguyên lượt đang đứng', () => {
    const problem = play(started(), [...TURN, ...SPEAK, { type: 'lost', reason: 'blocked' }])
    expect(phaseOf(send(problem, { type: 'noMic' }))).toBe('recording:1')
  })

  it('ghi lại: micro hỏng vẫn về được màn nghe lại, mọi đường đều về', () => {
    const retaking = () => play(review(), [{ type: 'reRecord', turn: 2 }])
    const broken = play(retaking(), [{ type: 'lost', reason: 'busy' }])
    expect(phaseOf(broken)).toBe('problem:2')
    for (const event of [{ type: 'backToReview' }, { type: 'noMic' }] as Short[]) {
      expect(send(broken, event).phase.kind).toBe('review')
    }
    expect(phaseOf(send(broken, { type: 'retry' }))).toBe('opening:2')
    expect(play(retaking(), [{ type: 'hidden' }, { type: 'backToReview' }]).phase.kind).toBe('review')
    expect(play(retaking(), [{ type: 'firstFrame' }, { type: 'silent' }, { type: 'backToReview' }]).phase.kind).toBe('review')
  })
})
