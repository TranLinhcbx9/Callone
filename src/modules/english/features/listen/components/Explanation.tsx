import { CheckIcon, EyeIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Answer, Question } from '@/modules/english/features/listen/domain/types'
import { cn } from '@/shared/lib/utils'

export interface ExplanationProps {
  question: Question
  answer: Answer
  speaking: boolean
  onSpeak: () => void
}

/** Kết quả một câu và điều cần nhớ. Không phải vùng live: trang đọc bằng một vùng riêng. */
export function Explanation({ question, answer, speaking, onSpeak }: ExplanationProps) {
  const [verdict, Icon] = answer.gaveUp
    ? (['Đáp án', EyeIcon] as const)
    : answer.correct
      ? (['Đúng rồi', CheckIcon] as const)
      : (['Chưa đúng', XIcon] as const)
  return (
    <div data-testid="listen-explanation" className="en-rise rounded-xl border border-border bg-card p-4 shadow-xs">
      <p
        className={cn(
          'flex items-center gap-2 font-semibold',
          answer.gaveUp ? 'text-foreground' : answer.correct ? 'text-positive' : 'text-negative',
        )}
      >
        <Icon className="size-5 shrink-0" aria-hidden="true" />
        <span>{verdict}</span>
      </p>
      {question.kind === 'pair' ? (
        <div className="mt-2">
          <p className="text-caption text-muted-foreground">Chỗ khác nhau</p>
          <p className="text-body">{question.pair.note}</p>
        </div>
      ) : (
        <div className="mt-2 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p lang="en" className="text-title font-semibold break-words">
              {question.en}
            </p>
            <p className="text-small text-muted-foreground">{question.vi}</p>
          </div>
          <SpeakButton label={`Nghe "${question.en}"`} speaking={speaking} onClick={onSpeak} />
        </div>
      )}
    </div>
  )
}
