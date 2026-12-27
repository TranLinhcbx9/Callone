import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import type { Word } from '@/modules/english/domain/types'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { Section } from '@/shared/ui/Section'

export interface SessionSummaryProps {
  total: number
  correct: number
  fresh: number
  streak: number
  /** Từ trả lời sai lần đầu. */
  missed: readonly Word[]
}

/** Đúng từ chừng này trở lên thì tung giấy vụn. */
const CELEBRATE_FROM = 0.8

export function SessionSummary({ total, correct, fresh, streak, missed }: SessionSummaryProps) {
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
        <h2 className="text-headline font-semibold">Xong bài</h2>
        <p className="text-body text-muted-foreground">
          {total} từ, đúng ngay lần đầu {correct}
        </p>
        <p className="text-small text-muted-foreground">
          {fresh > 0 && `${fresh} từ mới · `}
          {streak} ngày liền
        </p>
      </div>

      {missed.length > 0 && (
        <Section title="Cần xem lại" count={missed.length} className="en-rise">
          <ListGroup aria-label="Cần xem lại">
            {missed.map((word) => (
              <ListRow key={word.id} title={<span lang="en">{word.en}</span>} subtitle={word.vi} />
            ))}
          </ListGroup>
        </Section>
      )}
    </div>
  )
}
