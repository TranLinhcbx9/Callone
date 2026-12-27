import type { CSSProperties, Ref } from 'react'
import { CheckIcon, ClockIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { QuickPrompt } from '@/modules/english/features/quick/content'
import { MIN_PICKS_FOR_DAY, pickedCount, type Outcome, type Result } from '@/modules/english/features/quick/domain/round'
import { ListGroup } from '@/shared/ui/ListRow'
import { Section } from '@/shared/ui/Section'

export interface ResultScreenProps {
  results: readonly Result[]
  correct: number
  best: number
  /** Các câu chưa đúng của lượt này. */
  missed: readonly QuickPrompt[]
  speakingId: string | null
  /** Bỏ trống khi máy không đọc được. */
  onSayReply?: (prompt: QuickPrompt) => void
  headingRef?: Ref<HTMLHeadingElement>
}

/** Từ chừng này câu đúng thì tung giấy vụn. */
const CELEBRATE_FROM = 8

const DOTS: Record<Outcome, { icon: typeof CheckIcon; tone: string }> = {
  right: { icon: CheckIcon, tone: 'bg-positive-soft text-positive' },
  wrong: { icon: XIcon, tone: 'bg-negative-soft text-negative' },
  timeout: { icon: ClockIcon, tone: 'bg-muted text-muted-foreground' },
}

export function ResultScreen({ results, correct, best, missed, speakingId, onSayReply, headingRef }: ResultScreenProps) {
  const total = results.length
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 py-4 text-center">
        <div className="relative mb-2">
          <ProgressRing value={correct} max={total} size={128}>
            <span aria-hidden="true" className="tnum text-headline font-semibold">
              {correct}/{total}
            </span>
          </ProgressRing>
          <Celebration active={correct >= CELEBRATE_FROM} />
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="text-headline font-semibold outline-none">
          Xong lượt
        </h2>
        <p className="tnum text-body text-muted-foreground">
          Đúng {correct}/{total} câu
        </p>
        {best > 0 && <p className="tnum text-small text-muted-foreground">Kỷ lục {best}/10</p>}
        <div aria-hidden="true" className="mt-1 flex flex-wrap justify-center gap-1.5">
          {results.map((result, index) => {
            const { icon: Icon, tone } = DOTS[result.outcome]
            return (
              <span
                key={result.id}
                className={`en-rise flex size-6 items-center justify-center rounded-full ${tone}`}
                style={{ '--i': index } as CSSProperties}
              >
                <Icon className="size-3.5" />
              </span>
            )
          })}
        </div>
        {pickedCount(results) < MIN_PICKS_FOR_DAY && (
          <p className="text-small text-muted-foreground">Tự chọn ít nhất {MIN_PICKS_FOR_DAY} câu thì mới tính ngày học.</p>
        )}
      </div>

      {missed.length > 0 && (
        <Section title="Câu cần xem lại" count={missed.length} className="en-rise">
          <ListGroup aria-label="Câu cần xem lại">
            {missed.map((prompt) => (
              // Không dùng ListRow vì nó cắt câu dài bằng dấu ba chấm.
              <div key={prompt.id} role="listitem" className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 break-words">
                  <p lang="en" className="text-small text-muted-foreground">
                    {prompt.heard.en}
                  </p>
                  <p lang="en" className="text-body font-medium">
                    {prompt.reply.en}
                  </p>
                  <p className="text-small text-muted-foreground">{prompt.reply.vi}</p>
                </div>
                {onSayReply && (
                  <SpeakButton
                    label="Nghe câu đáp"
                    speaking={speakingId === `${prompt.id}/reply`}
                    onClick={() => onSayReply(prompt)}
                  />
                )}
              </div>
            ))}
          </ListGroup>
        </Section>
      )}
    </div>
  )
}
