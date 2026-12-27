import type { Ref } from 'react'
import { ReplyOptions } from '@/modules/english/components/ReplyOptions'
import type { Choice } from '@/modules/english/content/reply'
import type { Phase, Result } from '@/modules/english/features/quick/domain/round'
import { Button } from '@/shared/ui/button'

export interface AnswerFooterProps {
  phase: Exclude<Phase, 'done'>
  cue?: string
  choices: readonly Choice[]
  /** Đổi thì các lựa chọn được gắn lại từ đầu. */
  questionKey: string
  /** Kết quả của câu này, chỉ có ở bước xem đáp án. */
  result: Result | null
  onReveal: () => void
  onPick: (choice: Choice) => void
  onNext: () => void
  nextRef?: Ref<HTMLButtonElement>
}

/** Hết giờ thì hiện lý do của cả hai câu sai; chọn sai thì chỉ câu đã chọn. */
function wrongPickedOf(result: Result | null, choices: readonly Choice[]): string[] {
  if (result?.outcome === 'timeout') return choices.filter((choice) => !choice.correct).map((choice) => choice.en)
  return result?.outcome === 'wrong' && result.picked !== null ? [result.picked] : []
}

export function AnswerFooter({ phase, cue, choices, questionKey, result, onReveal, onPick, onNext, nextRef }: AnswerFooterProps) {
  return (
    <div className="flex flex-col gap-3">
      {cue && <p className="text-body font-medium">{cue}</p>}
      {phase === 'listen' ? (
        <Button type="button" variant="outline" size="lg" className="w-full" onClick={onReveal}>
          Hiện chữ
        </Button>
      ) : (
        <ReplyOptions
          key={questionKey}
          choices={choices}
          wrongPicked={wrongPickedOf(result, choices)}
          solved={phase === 'feedback'}
          onPick={onPick}
        />
      )}
      {phase === 'feedback' && (
        // Dính đáy: khu chân cao (chữ lớn, màn nhỏ) thì nút vẫn nằm trong tầm mắt.
        <div className="sticky bottom-0 z-10 bg-background pt-3">
          <Button ref={nextRef} type="button" size="lg" className="w-full" onClick={onNext}>
            Tiếp tục
          </Button>
        </div>
      )}
    </div>
  )
}
