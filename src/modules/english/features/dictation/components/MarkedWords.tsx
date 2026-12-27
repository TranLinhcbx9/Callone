import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { isEndingOnly, type Grade, type Mark } from '@/modules/english/features/dictation/domain/align'
import { cn } from '@/shared/lib/utils'

const STYLES: Record<'ok' | 'near' | 'wrong' | 'extra', { className: string; label: string }> = {
  ok: { className: '', label: '' },
  near: { className: 'text-warning underline decoration-wavy underline-offset-4', label: 'gần đúng' },
  wrong: { className: 'text-destructive line-through', label: 'sai' },
  extra: { className: 'text-destructive line-through', label: 'thừa' },
}

function Word({ mark, hint }: { mark: Mark; hint: boolean }) {
  if (mark.kind === 'missing') {
    // Ô rộng như nhau cho mọi từ để không lộ độ dài.
    return mark.expected.split(' ').map((word, i) => (
      <span key={i} className="inline-flex h-6 w-12 items-center rounded-sm border border-dashed border-destructive px-1">
        <span className="sr-only">thiếu một từ</span>
        {hint && <span lang="en">{word.charAt(0)}</span>}
      </span>
    ))
  }
  if (!mark.typed) return null
  const { className, label } = STYLES[mark.kind]
  return (
    <span>
      <span lang="en" className={className}>
        {mark.typed}
      </span>
      {label && <span className="sr-only"> ({label})</span>}
    </span>
  )
}

/** Các từ đã chấm: chữ người học gõ, không bao giờ hiện đáp án. */
export function MarkedWords({ marks, hint = false }: { marks: readonly Mark[]; hint?: boolean }) {
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-body">
      {marks.map((mark, i) => (
        <span key={i} className="en-rise inline-flex gap-x-1.5" style={{ '--i': i } as CSSProperties}>
          <Word mark={mark} hint={hint} />
        </span>
      ))}
    </p>
  )
}

/** Khối dấu chấm của một câu, kèm lời nhắc. Nơi dùng đổi `key` theo lần chấm để chạy lại hiệu ứng. */
export function CheckedLine({ grade, full, hint }: { grade: Grade; full: boolean; hint: boolean }) {
  const ending = grade.marks.some((mark) => mark.kind === 'near' && isEndingOnly(mark.typed, mark.expected))
  return (
    <div className={cn('flex flex-col gap-1', full ? 'en-pop' : 'en-shake')}>
      <MarkedWords marks={grade.marks} hint={hint} />
      {ending && <p className="text-small text-muted-foreground">Nghe kỹ đuôi từ</p>}
      {grade.apostrophe && <p className="text-small text-muted-foreground">Để ý dấu nháy đơn, ví dụ don't, I'm.</p>}
    </div>
  )
}
