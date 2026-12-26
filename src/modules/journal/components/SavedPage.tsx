import { ExternalLinkIcon } from 'lucide-react'
import type { Block } from '@/modules/journal/domain/document'
import { AppLink } from '@/shared/ui/AppLink'

/** Phần đã lưu của một ngày, chỉ đọc, như một trang sổ có ghi giờ. */
export function SavedPage({ blocks, link }: { blocks: Block[]; link: string | null }) {
  return (
    <section aria-labelledby="journal-saved" className="rounded-xl border border-border bg-card shadow-xs">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
        <h2 id="journal-saved" className="text-small font-medium text-muted-foreground">
          Đã lưu trên Drive
        </h2>
        {link && (
          <AppLink href={link} className="flex items-center gap-1 text-small font-medium text-primary">
            Mở trong Docs
            <ExternalLinkIcon className="size-3.5" aria-hidden="true" />
          </AppLink>
        )}
      </div>
      {blocks.length === 0 ? (
        <p className="px-4 py-3 text-small text-muted-foreground">Chưa viết gì cho ngày này.</p>
      ) : (
        <ol className="divide-y divide-border px-4">
          {blocks.map((block, index) => (
            <li key={index} className="py-3">
              {block.time && <p className="tnum mb-1 text-caption font-semibold text-primary">{block.time}</p>}
              <p className="text-body leading-relaxed break-words whitespace-pre-wrap">{block.text}</p>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
