import { TurtleIcon } from 'lucide-react'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import { SoundWaves } from '@/modules/english/features/listen/components/SoundWaves'
import { Button } from '@/shared/ui/button'

export interface BigSpeakerProps {
  speaking: boolean
  onPlay: () => void
  onSlow: () => void
}

/** Loa lớn của câu đang hỏi, kèm nút nghe chậm. */
export function BigSpeaker({ speaking, onPlay, onSlow }: BigSpeakerProps) {
  return (
    <div className="flex flex-col items-center gap-4 pt-2">
      <SoundWaves active={speaking}>
        <SpeakButton large speaking={speaking} label="Nghe câu đang hỏi" onClick={onPlay} />
      </SoundWaves>
      <Button type="button" variant="ghost" onClick={onSlow}>
        <TurtleIcon />
        Nghe chậm
      </Button>
    </div>
  )
}
