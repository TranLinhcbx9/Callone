import { PlayIcon, SquareIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase } from '@/modules/english/content/types'
import { Waveform } from '@/modules/english/features/speak/components/Waveform'
import type { Take } from '@/modules/english/features/speak/domain/samples'
import { Button } from '@/shared/ui/button'

export interface CompareCardProps {
  phrase: Phrase
  take: Take | null
  playingKey: string | null
  onModel?: () => void
  onSlow?: () => void
  onTake: () => void
  onBoth: () => void
  onStop: () => void
}

export function CompareCard({ phrase, take, playingKey, onModel, onSlow, onTake, onBoth, onStop }: CompareCardProps) {
  const takePlaying = playingKey === 'take'
  return (
    <div className="en-card-in flex flex-col gap-3">
      <p lang="en" className="text-center text-headline font-semibold text-balance">
        {phrase.en}
      </p>
      <div className="flex min-h-14 items-center gap-2 rounded-xl border border-border bg-card px-3 py-2">
        <span className="w-20 shrink-0 text-small text-muted-foreground">Mẫu</span>
        {onModel && <SpeakButton label="Nghe câu mẫu" speaking={playingKey === 'model'} onClick={onModel} />}
        {onSlow && (
          <Button type="button" variant="outline" aria-label="Nghe chậm" onClick={onSlow}>
            Chậm
          </Button>
        )}
      </div>
      {take && (
        <>
          <div className="flex min-h-14 items-center gap-2 rounded-xl bg-primary-soft px-3 py-2 text-primary-soft-foreground">
            <span className="w-20 shrink-0 text-small">Giọng bạn</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="shrink-0 rounded-full bg-card"
              aria-label={takePlaying ? 'Dừng phát' : 'Nghe giọng bạn'}
              onClick={takePlaying ? onStop : onTake}
            >
              {takePlaying ? <SquareIcon /> : <PlayIcon />}
            </Button>
            <Waveform take={take} playing={takePlaying} />
          </div>
          <Button type="button" variant="soft" size="lg" onClick={onBoth}>
            <PlayIcon />
            Nghe liền hai giọng
          </Button>
        </>
      )}
    </div>
  )
}
