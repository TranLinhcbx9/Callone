import { useEffect, useState, type KeyboardEvent, type Ref } from 'react'
import { looksVietnamese } from '@/modules/english/features/dictation/domain/align'
import { cn } from '@/shared/lib/utils'
import { Notice } from '@/shared/ui/Notice'

const WARN_DELAY_MS = 500

export interface DictationFieldProps {
  ref?: Ref<HTMLTextAreaElement>
  value: string
  onChange: (value: string) => void
  /** Có thì Enter gọi hàm này; không thì Enter xuống dòng. */
  onEnter?: () => void
  label: string
  maxLength: number
  rows?: number
  enterKeyHint?: 'go' | 'next'
  /** Câu đã chốt: vẫn giữ focus (và bàn phím) nhưng không sửa được. */
  closed?: boolean
  /** Ô một câu: xuống dòng thành dấu cách (bàn phím điện thoại có thể gửi Enter như vậy). */
  singleLine?: boolean
  /** Vừa bấm chấm khi còn chữ có dấu: báo ngay, không chờ. */
  blocked?: boolean
  className?: string
}

/** Ô chép. textarea thường, không dùng bản shared (tự giãn và chữ nhỏ ở md). */
export function DictationField({ ref, value, onChange, onEnter, label, maxLength, rows, enterKeyHint, closed, singleLine, blocked, className }: DictationFieldProps) {
  const [settled, setSettled] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(looksVietnamese(value)), WARN_DELAY_MS)
    return () => window.clearTimeout(timer)
  }, [value])
  const warn = !closed && (settled || blocked) && looksVietnamese(value)

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || !onEnter) return
    event.preventDefault()
    if (event.nativeEvent.isComposing || event.repeat) return
    onEnter()
  }

  return (
    <div className="flex flex-col gap-2">
      <textarea
        ref={ref}
        lang="en"
        autoCapitalize="none"
        autoCorrect="off"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        aria-readonly={closed || undefined}
        maxLength={maxLength}
        rows={rows}
        enterKeyHint={enterKeyHint}
        value={value}
        onChange={(event) => {
          if (closed) return
          onChange(singleLine ? event.target.value.replace(/[\r\n]+/g, ' ') : event.target.value)
        }}
        onKeyDown={onKeyDown}
        onFocus={(event) => event.target.scrollIntoView({ block: 'nearest' })}
        className={cn(
          'w-full resize-none rounded-lg border border-input bg-card px-3 py-2 text-base shadow-xs outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30',
          closed && 'bg-muted text-muted-foreground',
          className,
        )}
      />
      {warn && <Notice tone="warning">Bàn phím đang gõ tiếng Việt. Chuyển sang tiếng Anh rồi sửa lại.</Notice>}
    </div>
  )
}
