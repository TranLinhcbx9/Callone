import '@/modules/english/motion.css'
import { AcceptedList, type AcceptedListProps } from '@/modules/english/features/speak/components/AcceptedList'
import { MeaningCheck, type MeaningCheckProps } from '@/modules/english/features/speak/components/MeaningCheck'
import { TakeBubble, type TakeBubbleProps } from '@/modules/english/features/speak/components/TakeBubble'

export interface CheckPanelProps {
  /** null: không ghi âm lượt này. */
  take: TakeBubbleProps | null
  list: AcceptedListProps
  check: MeaningCheckProps
}

/** Sau mỗi lượt của "Dừng từng lượt": nghe lại mình, xem các cách nói, so ý nếu muốn. */
export function CheckPanel({ take, list, check }: CheckPanelProps) {
  return (
    <div className="en-card-in flex flex-col gap-4">
      {take && <TakeBubble {...take} />}
      <AcceptedList {...list} />
      <MeaningCheck {...check} />
    </div>
  )
}
