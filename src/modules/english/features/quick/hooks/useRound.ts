/** Nối lượt Phản xạ (domain/round) với giọng đọc, đồng hồ và dữ liệu trên máy. */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { choicesOf, type Choice } from '@/modules/english/content/reply'
import { seededRandom } from '@/modules/english/domain/random'
import { QUICK_PROMPTS, type QuickPrompt } from '@/modules/english/features/quick/content'
import { quickSlice, saveAnswer, saveBest } from '@/modules/english/features/quick/data/quick'
import { timeLeft } from '@/modules/english/features/quick/domain/countdown'
import {
  correctCount,
  countsAsDay,
  planRound,
  reduceRound,
  type Action,
  type RoundState,
} from '@/modules/english/features/quick/domain/round'
import { PARTNER_PITCH, useSpeech } from '@/modules/english/hooks/useSpeech'
import { englishStore } from '@/modules/english/storage'
import { todayIsoDate } from '@/shared/lib/date'

const TICK_MS = 100

const PROMPTS = new Map(QUICK_PROMPTS.map((prompt) => [prompt.id, prompt]))

export function findPrompt(id: string): QuickPrompt | undefined {
  return PROMPTS.get(id)
}

export function useRound() {
  // Ref là bản thật để hai sự kiện đến sát nhau (chạm và hết giờ) thấy ngay kết quả của nhau; state chỉ để vẽ.
  const current = useRef<RoundState | null>(null)
  const [view, setView] = useState<{ round: RoundState | null; now: number }>({ round: null, now: 0 })
  const { supported, speakingId, speak, stop, unlock } = useSpeech()

  /** null: hành động bị bỏ qua. */
  const apply = useCallback((action: Action): RoundState | null => {
    const next = reduceRound(current.current, action)
    if (next === current.current) return null
    current.current = next
    setView({ round: next, now: action.now })
    return next
  }, [])

  const sayHeard = useCallback(
    (state: RoundState) => {
      const prompt = findPrompt(state.ids[state.index]!)
      if (!prompt) return
      const { index } = state
      speak(prompt.heard.en, {
        id: prompt.id,
        pitch: PARTNER_PITCH,
        onEnd: () => {
          apply({ type: 'heard', index, hidden: document.visibilityState === 'hidden', now: performance.now() })
        },
      })
    },
    [apply, speak],
  )

  /** Lưu ngay khi một câu được chấm, để thoát giữa chừng hay ở câu cuối vẫn tính. */
  const settle = useCallback(
    (state: RoundState) => {
      stop()
      const result = state.results.at(-1)!
      saveAnswer(result.id, result.outcome === 'right')
      if (state.results.length < state.ids.length) return
      saveBest(correctCount(state.results))
      if (countsAsDay(state.results)) englishStore.recordDay(todayIsoDate())
    },
    [stop],
  )

  const listens = () => supported && englishStore.getState().settings.autoSpeak

  // Giọng đọc chỉ được bắt đầu trong các hàm xử lý cú chạm dưới đây, không bao giờ từ effect.
  const start = () => {
    stop()
    unlock()
    const { missed, timer } = quickSlice.get()
    const ids = planRound(
      QUICK_PROMPTS.map((prompt) => prompt.id),
      missed,
      Math.random,
    )
    const seed = Math.floor(Math.random() * 2 ** 31)
    const state = apply({ type: 'start', ids, seed, timed: timer, listen: listens(), now: performance.now() })
    if (state?.phase === 'listen') sayHeard(state)
  }

  const next = () => {
    const before = current.current
    if (!before) return
    const state = apply({ type: 'next', index: before.index, listen: listens(), now: performance.now() })
    if (!state) return
    if (state.phase === 'listen') sayHeard(state)
    else stop()
  }

  const reveal = () => {
    const before = current.current
    if (!before) return
    const hidden = document.visibilityState === 'hidden'
    apply({ type: 'heard', index: before.index, hidden, now: performance.now() })
  }

  const pick = (choice: Choice) => {
    const before = current.current
    if (!before) return
    const { en, correct } = choice
    const state = apply({ type: 'pick', index: before.index, en, correct, now: performance.now() })
    if (state) settle(state)
  }

  /** Nghe lại câu vừa nghe. Đồng hồ đứng tới khi đọc xong; bấm lần nữa thì chỉ lượt cuối cho chạy tiếp. */
  const replay = () => {
    const before = current.current
    const said = before && findPrompt(before.ids[before.index]!)
    if (!before || !said) return
    const { index } = before
    apply({ type: 'hold', hold: 'replay', index, now: performance.now() })
    speak(said.heard.en, {
      id: said.id,
      pitch: PARTNER_PITCH,
      onEnd: () => {
        apply({ type: 'release', hold: 'replay', index, now: performance.now() })
      },
    })
  }

  const sayReply = (said: QuickPrompt) => speak(said.reply.en, { id: `${said.id}/reply` })

  const { round } = view
  /** Bản thật đã sang bước khác mà màn chưa vẽ lại (vừa hết giờ): cú chạm lúc này nhắm vào màn cũ. */
  const stale = () => current.current?.phase !== round?.phase
  const running = round?.phase === 'answer' && round.clock !== null && round.clock.since !== null

  useEffect(() => {
    if (!running) return
    const timer = window.setInterval(() => {
      const before = current.current
      if (!before?.clock) return
      const now = performance.now()
      if (timeLeft(before.clock, now) > 0) {
        setView((shown) => ({ ...shown, now }))
        return
      }
      const state = apply({ type: 'expire', index: before.index, now })
      if (state) settle(state)
    }, TICK_MS)
    return () => window.clearInterval(timer)
  }, [running, apply, settle])

  useEffect(() => {
    const onVisibility = () => {
      const before = current.current
      if (!before) return
      const type = document.visibilityState === 'hidden' ? 'hold' : 'release'
      apply({ type, hold: 'hidden', index: before.index, now: performance.now() })
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [apply])

  const asking = round && round.phase !== 'done' ? round : null
  const prompt = (asking && findPrompt(asking.ids[asking.index]!)) ?? null
  const seed = asking ? asking.seed + asking.index : 0
  const choices = useMemo(() => (prompt ? choicesOf(prompt, seededRandom(seed)) : []), [prompt, seed])

  return {
    round,
    prompt,
    choices,
    /** Số ms còn lại, null khi tắt tính giờ. */
    left: round?.clock ? timeLeft(round.clock, view.now) : null,
    start,
    reveal,
    pick,
    next,
    replay,
    sayReply,
    stale,
    supported,
    speakingId,
  }
}
