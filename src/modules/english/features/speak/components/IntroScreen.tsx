import { MicIcon } from 'lucide-react'
import { useId, type CSSProperties } from 'react'
import '@/modules/english/motion.css'
import type { Situation } from '@/modules/english/content/types'
import { SpeakArt } from '@/modules/english/features/speak/components/SpeakArt'
import { Checkbox } from '@/shared/ui/checkbox'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'

export interface IntroScreenProps {
  situation: Situation
  stepwise: boolean
  onStepwise: (on: boolean) => void
  autoEnd: boolean
  onAutoEnd: (on: boolean) => void
}

const order = (index: number) => ({ '--i': index }) as CSSProperties

export function IntroScreen({ situation, stepwise, onStepwise, autoEnd, onAutoEnd }: IntroScreenProps) {
  const autoId = useId()
  const count = situation.turns.length

  return (
    <div className="flex flex-col gap-5 text-center">
      <SpeakArt situation={situation} />
      <div className="en-rise flex flex-col gap-1.5" style={order(1)}>
        <p className="text-body">{situation.setting}</p>
        <p className="text-small text-muted-foreground">
          Máy đóng vai: <span className="font-medium text-foreground">{situation.partnerName}</span>
        </p>
        <p className="text-small text-muted-foreground">
          {count} lượt, khoảng {Math.ceil(count / 2)} phút
        </p>
      </div>
      <div className="en-rise flex flex-col gap-2 text-small text-muted-foreground" style={order(2)}>
        <p>Nói khác câu mẫu cũng được, miễn đúng ý.</p>
        <p>
          Máy nói theo kịch bản. Nó chỉ biết bạn đã nói và đã dừng, không hiểu bạn nói gì và không chấm phát âm.
        </p>
      </div>
      <div className="en-rise flex flex-col gap-3" style={order(3)}>
        <SegmentedControl
          ariaLabel="Cách luyện"
          value={stepwise ? 'step' : 'flow'}
          onValueChange={(value) => onStepwise(value === 'step')}
          options={[
            { value: 'flow', label: 'Nói liền mạch' },
            { value: 'step', label: 'Dừng từng lượt' },
          ]}
        />
        <label htmlFor={autoId} className="flex min-h-10 items-center justify-center gap-2.5 text-small">
          <Checkbox id={autoId} checked={autoEnd} onCheckedChange={(checked) => onAutoEnd(checked === true)} />
          Tự nhận ra lúc nói xong
        </label>
      </div>
      <p className="en-rise flex items-start gap-2.5 rounded-lg bg-muted px-3 py-2.5 text-left text-small text-muted-foreground" style={order(4)}>
        <MicIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        Máy sẽ hỏi quyền micro. Bản ghi chỉ nằm trong máy, rời bài là mất.
      </p>
    </div>
  )
}
