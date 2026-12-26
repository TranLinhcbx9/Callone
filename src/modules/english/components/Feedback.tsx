import { SpeakButton } from '@/modules/english/components/SpeakButton'
import { Notice } from '@/shared/ui/Notice'

/** Kết quả một câu: đúng, hoặc sai kèm đáp án. */
export function Feedback({ correct, answer, onSpeak }: { correct: boolean; answer: string; onSpeak?: () => void }) {
  return (
    <div className="flex items-center gap-2">
      <Notice tone={correct ? 'positive' : 'warning'} className="min-w-0 flex-1">
        {correct ? 'Đúng rồi' : `Chưa đúng. Đáp án: ${answer}`}
      </Notice>
      {onSpeak && <SpeakButton onClick={onSpeak} />}
    </div>
  )
}
