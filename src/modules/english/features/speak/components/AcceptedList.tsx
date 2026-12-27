import { SpeakButton } from '@/modules/english/components/SpeakButton'

export interface AcceptedListProps {
  cue: string
  /** Câu mẫu đứng đầu. */
  replies: readonly string[]
  /** Khóa phát của từng câu là `${keyPrefix}-${index}`. */
  keyPrefix: string
  playingKey: string | null
  /** Bỏ trống khi máy không đọc được. */
  onSpeak?: (text: string, key: string) => void
}

export function AcceptedList({ cue, replies, keyPrefix, playingKey, onSpeak }: AcceptedListProps) {
  return (
    <div className="flex flex-col gap-1">
      <p className="text-small text-muted-foreground">
        Nói cách nào cũng được, miễn đúng ý &ldquo;{cue}&rdquo;:
      </p>
      <ul className="divide-y divide-border rounded-xl border border-border bg-card">
        {replies.map((reply, index) => {
          const key = `${keyPrefix}-${index}`
          return (
            <li key={reply} className="flex min-h-12 items-center gap-2 py-1 pr-1.5 pl-3">
              <span lang="en" className="min-w-0 flex-1 text-body">
                {reply}
              </span>
              {onSpeak && (
                <SpeakButton label="Nghe câu này" speaking={playingKey === key} onClick={() => onSpeak(reply, key)} />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
