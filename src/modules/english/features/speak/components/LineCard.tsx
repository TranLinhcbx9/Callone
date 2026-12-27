import '@/modules/english/motion.css'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase } from '@/modules/english/content/types'
import { Button } from '@/shared/ui/button'

export interface LineCardProps {
  phrase: Phrase
  playingKey: string | null
  /** Bỏ trống khi micro đang mở hoặc máy không đọc được. */
  onSpeak?: () => void
  onSlow?: () => void
}

/** Câu cần nói: hoàn cảnh, tiếng Việt, tiếng Anh. */
export function LineCard({ phrase, playingKey, onSpeak, onSlow }: LineCardProps) {
  return (
    <div className="en-card-in flex flex-col items-center gap-3 rounded-2xl border border-border bg-card px-4 py-6 text-center shadow-xs">
      <p className="text-small text-muted-foreground">{phrase.cue}</p>
      <p className="text-body">{phrase.vi}</p>
      <p lang="en" className="text-headline font-semibold text-balance">
        {phrase.en}
      </p>
      {(onSpeak || onSlow) && (
        <div className="flex items-center gap-3">
          {onSpeak && <SpeakButton label="Nghe câu mẫu" speaking={playingKey === 'model'} onClick={onSpeak} />}
          {onSlow && (
            <Button type="button" variant="outline" aria-label="Nghe chậm" onClick={onSlow}>
              Chậm
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
