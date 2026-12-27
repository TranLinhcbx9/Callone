import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase } from '@/modules/english/content/types'

export interface PhraseListProps {
  label: string
  phrases: readonly Phrase[]
  speakingId: string | null
  /** Bỏ trống khi máy không đọc được. */
  onSpeak?: (en: string) => void
}

/** Danh sách câu kèm nghĩa. Không dùng ListRow vì ListRow cắt chữ, còn ở đây phải đọc được cả câu. */
export function PhraseList({ label, phrases, speakingId, onSpeak }: PhraseListProps) {
  return (
    <ul aria-label={label} className="divide-y divide-border rounded-xl border border-border bg-card shadow-xs">
      {phrases.map((phrase) => (
        <li key={phrase.id} className="flex items-center gap-3 px-4 py-3">
          <div className="min-w-0 flex-1">
            <p lang="en" className="text-body leading-snug font-medium break-words">
              {phrase.en}
            </p>
            <p className="mt-0.5 text-small break-words text-muted-foreground">{phrase.vi}</p>
          </div>
          {onSpeak && (
            <SpeakButton
              label={`Nghe câu: ${phrase.en}`}
              speaking={speakingId === phrase.en}
              onClick={() => onSpeak(phrase.en)}
            />
          )}
        </li>
      ))}
    </ul>
  )
}
