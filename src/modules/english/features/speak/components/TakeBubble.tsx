import { PlayIcon, SquareIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { formatClock } from '@/modules/english/features/speak/components/clock'
import { Waveform } from '@/modules/english/features/speak/components/Waveform'
import type { Take } from '@/modules/english/features/speak/domain/samples'
import { Button } from '@/shared/ui/button'

export interface TakeBubbleProps {
  take: Take
  /** Bỏ trống thì không có nút phát: bắt buộc khi micro có thể đang mở. */
  onPlay?: () => void
  onStop?: () => void
  playing?: boolean
  capped?: boolean
}

/** Bản ghi của người học, nằm bên phải như câu của mình trong khung chat. */
export function TakeBubble({ take, onPlay, onStop, playing, capped }: TakeBubbleProps) {
  return (
    <div className="flex flex-col items-end gap-1">
      <div className="en-bubble flex w-[85%] max-w-80 origin-bottom-right items-center gap-2.5 rounded-2xl rounded-br-md bg-primary-soft py-2 pr-3.5 pl-2 text-primary-soft-foreground">
        {onPlay && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="shrink-0 rounded-full bg-card"
            aria-label={playing ? 'Dừng phát' : 'Nghe giọng bạn'}
            onClick={playing ? onStop : onPlay}
          >
            {playing ? <SquareIcon /> : <PlayIcon />}
          </Button>
        )}
        <span className="tnum shrink-0 pl-1.5 text-caption font-medium">
          <span className="sr-only">Giọng bạn </span>
          {formatClock(take.ms)}
        </span>
        <Waveform take={take} playing={playing} />
      </div>
      {capped && <p className="px-1 text-caption text-muted-foreground">Dừng ở 30 giây</p>}
    </div>
  )
}
