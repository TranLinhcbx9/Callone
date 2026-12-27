/** Reducer chạy đồng bộ: nơi gọi biết ngay trạng thái mới để làm việc kèm theo trong cùng cú chạm. */
import { useCallback, useRef, useState } from 'react'
import type { Situation } from '@/modules/english/content/types'
import { markDone } from '@/modules/english/features/speak/data/speak'
import {
  countsAsDone,
  initialState,
  reduce,
  type ConversationEvent,
  type ConversationState,
} from '@/modules/english/features/speak/domain/conversation'
import { englishStore } from '@/modules/english/storage'
import { todayIsoDate } from '@/shared/lib/date'

export function useConversation(situation: Situation, stepwise: boolean) {
  const [state, setState] = useState(() => initialState(situation.turns.length, stepwise))
  const current = useRef(state)
  const saved = useRef(false)

  const send = useCallback(
    (event: ConversationEvent): { prev: ConversationState; next: ConversationState } => {
      const prev = current.current
      const next = reduce(prev, event, situation.turns, Boolean(situation.closing))
      if (next === prev) return { prev, next }
      current.current = next
      setState(next)
      if (event.type === 'restart') saved.current = false
      // Lưu ngay khi qua lượt cuối: thoát trước khi nghe lại vẫn tính.
      const finished = next.phase.kind === 'closing' || next.phase.kind === 'review'
      if (finished && !saved.current && countsAsDone(next.results)) {
        saved.current = true
        const today = todayIsoDate()
        markDone(situation.id, today)
        englishStore.recordDay(today)
      }
      return { prev, next }
    },
    [situation],
  )

  return { state, send, stateRef: current }
}
