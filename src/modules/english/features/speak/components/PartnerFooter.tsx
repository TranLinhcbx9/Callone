import '@/modules/english/motion.css'
import { Button } from '@/shared/ui/button'
import { MemberAvatar } from '@/shared/ui/MemberAvatar'
import { cn } from '@/shared/lib/utils'

export interface PartnerFooterProps {
  name: string
  /** Máy có giọng đọc. Không có thì người học đọc chữ rồi tự bấm đi tiếp. */
  speaking: boolean
  onPrevious?: () => void
  /** Câu kết không có giọng đọc thì nút là "Xem lại". */
  closing?: boolean
  onNext: () => void
  onNoMic?: () => void
}

const BARS = ['h-3', 'h-5', 'h-7', 'h-4', 'h-6', 'h-3']

export function PartnerFooter({ name, speaking, onPrevious, closing, onNext, onNoMic }: PartnerFooterProps) {
  return (
    <div className="en-card-in flex flex-col gap-2">
      <div className="flex items-center justify-center gap-4 py-2">
        <span className={cn('relative rounded-full', speaking && 'en-ripple')}>
          <MemberAvatar name={name} size="xl" />
        </span>
        {speaking && (
          <div className="flex flex-col items-start gap-1">
            <span aria-hidden="true" className="en-typing flex h-7 items-center gap-1">
              {BARS.map((height, index) => (
                <span key={index} className={cn('w-1 rounded-full bg-primary', height)} />
              ))}
            </span>
            <p className="text-small text-muted-foreground">{name} đang nói…</p>
          </div>
        )}
      </div>
      {onPrevious && (
        <Button type="button" variant="outline" onClick={onPrevious}>
          Nói lại câu vừa rồi
        </Button>
      )}
      {!closing && (
        <Button type="button" size="lg" variant={speaking ? 'outline' : 'default'} onClick={onNext}>
          {speaking ? 'Tới lượt tôi luôn' : 'Tới lượt tôi'}
        </Button>
      )}
      {closing && !speaking && (
        <Button type="button" size="lg" onClick={onNext}>
          Xem lại
        </Button>
      )}
      {onNoMic && (
        <Button type="button" variant="ghost" onClick={onNoMic}>
          Không ghi âm
        </Button>
      )}
    </div>
  )
}
