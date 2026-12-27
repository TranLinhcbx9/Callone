import type { CSSProperties, Ref } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import { playedLine } from '@/modules/english/features/listen/domain/round'
import type { Question } from '@/modules/english/features/listen/domain/types'
import { cn } from '@/shared/lib/utils'
import { ListGroup } from '@/shared/ui/ListRow'
import { Section } from '@/shared/ui/Section'

export interface ResultViewProps {
  questions: readonly Question[]
  marks: readonly boolean[]
  speakingId: string | null
  onSpeak: (id: string, en: string) => void
  /** Để trang đưa focus tới khi hiện kết quả. */
  headingRef?: Ref<HTMLHeadingElement>
}

/** Đúng từ chừng này trở lên thì tung giấy vụn. */
const CELEBRATE_FROM = 0.8

export function ResultView({ questions, marks, speakingId, onSpeak, headingRef }: ResultViewProps) {
  const total = questions.length
  const correct = marks.filter(Boolean).length
  const missed = questions.filter((_, index) => !marks[index])

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 pt-4 text-center">
        <div className="relative mb-2">
          <ProgressRing value={correct} max={total} size={112}>
            {/* Câu ngay dưới đã nói đủ, không cần đọc hai lần. */}
            <span aria-hidden="true" className="tnum text-headline font-semibold">
              {correct}/{total}
            </span>
          </ProgressRing>
          <Celebration active={total > 0 && correct / total >= CELEBRATE_FROM} />
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="text-headline font-semibold outline-none">
          Xong lượt nghe
        </h2>
        <p className="text-body text-muted-foreground">
          Nghe ra ngay {correct}/{total} câu
        </p>
        <div aria-hidden="true" className="mt-1 flex flex-wrap justify-center gap-1 sm:gap-1.5">
          {marks.map((mark, index) => (
            <span
              key={index}
              style={{ '--i': index } as CSSProperties}
              className={cn(
                'en-rise inline-flex size-6 items-center justify-center rounded-full',
                mark ? 'bg-positive-soft text-positive' : 'bg-negative-soft text-negative',
              )}
            >
              {mark ? <CheckIcon className="size-3.5" /> : <XIcon className="size-3.5" />}
            </span>
          ))}
        </div>
      </div>

      {missed.length > 0 && (
        <Section title="Cần nghe lại" count={missed.length} description="Lượt sau sẽ ưu tiên hỏi lại." className="en-rise">
          <ListGroup aria-label="Cần nghe lại">
            {missed.map((question) => {
              const line = playedLine(question)
              return (
                <div key={question.id} role="listitem" className="flex min-h-14 items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p lang="en" className="text-body font-medium break-words">
                      {line.en}
                    </p>
                    <p className="text-small text-muted-foreground">{line.vi}</p>
                  </div>
                  <SpeakButton
                    label={`Nghe "${line.en}"`}
                    speaking={speakingId === question.id}
                    onClick={() => onSpeak(question.id, line.en)}
                  />
                </div>
              )
            })}
          </ListGroup>
        </Section>
      )}
    </div>
  )
}
