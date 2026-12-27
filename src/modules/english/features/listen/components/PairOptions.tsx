import type { CSSProperties, MouseEvent } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import { diffParts } from '@/modules/english/features/listen/domain/diff'
import type { Answer, PairQuestion, Side } from '@/modules/english/features/listen/domain/types'
import { cn } from '@/shared/lib/utils'

export interface PairOptionsProps {
  question: PairQuestion
  answer: Answer | null
  speakingId: string | null
  onPick: (side: Side, event: MouseEvent) => void
  onSpeak: (side: Side) => void
}

/** Hai câu để chọn. Chấm xong thì mỗi thẻ mở ra nghĩa, chỗ khác nhau và nút loa để so. */
export function PairOptions({ question, answer, speakingId, onPick, onSpeak }: PairOptionsProps) {
  return (
    <div role="group" aria-label="Lựa chọn" className="flex flex-col gap-3">
      {question.order.map((side, index) => {
        const line = question.pair[side]
        const played = side === question.played
        const wrong = answer?.side === side && !played
        const parts = diffParts(line.en, question.pair[side === 'a' ? 'b' : 'a'].en)
        return (
          <div key={side} className="en-rise" style={{ '--i': index } as CSSProperties}>
            {answer === null ? (
              <button
                type="button"
                lang="en"
                onClick={(event) => onPick(side, event)}
                className="flex min-h-14 w-full items-center rounded-lg border border-input bg-card px-4 py-3 text-left text-body font-medium shadow-xs transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                <span className="min-w-0 break-words">{line.en}</span>
              </button>
            ) : (
              <div
                className={cn(
                  'flex items-center gap-3 rounded-lg border px-4 py-3',
                  played && 'border-positive/40 bg-positive-soft',
                  wrong && 'en-shake border-negative/40 bg-negative-soft',
                  !played && !wrong && 'border-border bg-card',
                  played && answer.correct && 'en-pop',
                )}
              >
                <div className="min-w-0 flex-1">
                  <p lang="en" className="text-body font-medium break-words">
                    {parts.before}
                    {parts.diff && (
                      // Thẻ đã tô xanh hay đỏ thì nền xanh nhạt chìm mất, nên dùng nền thẻ.
                      <mark
                        className={cn(
                          '-mx-0.5 rounded px-1 font-semibold text-primary-soft-foreground',
                          played || wrong ? 'bg-card' : 'bg-primary-soft',
                        )}
                      >
                        {parts.diff}
                      </mark>
                    )}
                    {parts.after}
                  </p>
                  <p className="text-small text-foreground/80">{line.vi}</p>
                  {(played || wrong) && (
                    <p className={cn('mt-1 flex items-center gap-1 font-medium', played ? 'text-positive' : 'text-negative')}>
                      {played ? (
                        <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
                      ) : (
                        <XIcon className="size-4 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-caption">{played ? 'Câu vừa đọc' : 'Bạn đã chọn'}</span>
                    </p>
                  )}
                </div>
                <SpeakButton label={`Nghe "${line.en}"`} speaking={speakingId === side} onClick={() => onSpeak(side)} />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
