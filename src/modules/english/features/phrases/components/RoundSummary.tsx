import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import type { Phrase } from '@/modules/english/content/types'
import { PhraseList } from '@/modules/english/features/phrases/components/PhraseList'
import { Section } from '@/shared/ui/Section'

export interface RoundSummaryProps {
  total: number
  correct: number
  fresh: number
  /** Câu chưa đạt ngay lần đầu. */
  missed: readonly Phrase[]
  speakingId: string | null
  onSpeak?: (en: string) => void
}

/** Đạt từ chừng này trở lên thì tung giấy vụn. */
const CELEBRATE_FROM = 0.8

export function RoundSummary({ total, correct, fresh, missed, speakingId, onSpeak }: RoundSummaryProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <div className="relative mb-2">
          <ProgressRing value={correct} max={total} size={112}>
            {/* Câu ngay dưới đã nói đủ, không cần đọc hai lần. */}
            <span aria-hidden="true" className="tnum text-headline font-semibold">
              {correct}/{total}
            </span>
          </ProgressRing>
          <Celebration active={total > 0 && correct / total >= CELEBRATE_FROM} />
        </div>
        <h2 className="en-rise text-headline font-semibold">Xong lượt ôn</h2>
        <p className="en-rise text-body text-muted-foreground">
          {total} câu, đúng ngay lần đầu {correct}
        </p>
        {fresh > 0 && <p className="text-small text-muted-foreground">{fresh} câu mới</p>}
      </div>

      {missed.length > 0 && (
        <Section title="Cần xem lại" count={missed.length} className="en-rise">
          <PhraseList label="Cần xem lại" phrases={missed} speakingId={speakingId} onSpeak={onSpeak} />
        </Section>
      )}
    </div>
  )
}
