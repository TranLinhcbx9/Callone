import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { QuickArt } from '@/modules/english/features/quick/components/QuickArt'
import { Badge } from '@/shared/ui/badge'
import { Checkbox } from '@/shared/ui/checkbox'

export interface StartScreenProps {
  best: number
  timer: boolean
  onTimerChange: (on: boolean) => void
}

const rise = (index: number) => ({ '--i': index }) as CSSProperties

export function StartScreen({ best, timer, onTimerChange }: StartScreenProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <div className="en-rise" style={rise(0)}>
        <QuickArt />
      </div>
      <div className="en-rise flex flex-col gap-1.5" style={rise(1)}>
        <p className="text-title font-semibold">Nghe một câu, đáp ngay như ngoài đời.</p>
        <p className="text-small text-muted-foreground">10 câu một lượt. Bật tính giờ thì mỗi câu có 10 giây để đáp.</p>
      </div>
      {best > 0 && (
        <div className="en-rise" style={rise(2)}>
          <Badge variant="soft">
            {/* Cỡ chữ đặt ở trong vì cn trong Badge bỏ cỡ chữ khi đứng cạnh màu chữ. */}
            <span className="tnum text-small">Kỷ lục {best}/10</span>
          </Badge>
        </div>
      )}
      <label
        className="en-rise flex min-h-12 w-full items-center gap-3 rounded-xl border border-border bg-card px-4 text-left text-body shadow-xs"
        style={rise(3)}
      >
        <Checkbox checked={timer} onCheckedChange={(checked) => onTimerChange(checked === true)} />
        Tính giờ
      </label>
    </div>
  )
}
