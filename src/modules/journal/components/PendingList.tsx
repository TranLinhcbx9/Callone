import type { QueuedBlock } from '@/modules/journal/domain/entry'
import { Button } from '@/shared/ui/button'

interface PendingListProps {
  queue: QueuedBlock[]
  /** Ô viết đang trống và không có lần đẩy nào đang chạy. */
  canEdit: boolean
  onEdit: (index: number) => void
}

/** Các đoạn đã bấm Lưu nhưng còn nằm trên máy. */
export function PendingList({ queue, canEdit, onEdit }: PendingListProps) {
  return (
    <section aria-labelledby="journal-pending" className="rounded-xl border border-dashed border-border bg-card">
      <h2 id="journal-pending" className="border-b border-border px-4 py-2.5 text-small font-medium text-muted-foreground">
        Trên máy, chưa lên Drive
      </h2>
      <ol className="divide-y divide-border px-4">
        {queue.map((block, index) => (
          <li key={index} className="py-3">
            <div className="mb-1 flex items-center justify-between gap-3">
              <p className="tnum text-caption font-semibold text-primary">{block.time}</p>
              {!block.sent && (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={!canEdit}
                  aria-label={`Sửa đoạn ${block.time}`}
                  onClick={() => onEdit(index)}
                >
                  Sửa
                </Button>
              )}
            </div>
            <p className="text-body leading-relaxed break-words whitespace-pre-wrap">{block.text}</p>
          </li>
        ))}
      </ol>
    </section>
  )
}
