import { CheckIcon } from 'lucide-react'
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

export function SessionSummary({ total, correct, fresh, streak, missed }: SessionSummaryProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-2 py-6 text-center">
        <div className="flex size-14 items-center justify-center rounded-full bg-positive-soft text-positive">
          <CheckIcon className="size-6" aria-hidden="true" />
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
        <Section title="Cần xem lại" count={missed.length}>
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
