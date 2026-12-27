import { useState, type Ref } from 'react'
import '@/modules/english/motion.css'
import { ChatBubble } from '@/modules/english/components/ChatBubble'
import { Stage } from '@/modules/english/features/quick/components/Stage'
import { TimerBar } from '@/modules/english/features/quick/components/TimerBar'
import type { QuickPrompt } from '@/modules/english/features/quick/content'
import { WARN_MS, type Outcome, type Phase } from '@/modules/english/features/quick/domain/round'

export interface QuestionViewProps {
  prompt: QuickPrompt
  phase: Exclude<Phase, 'done'>
  number: number
  total: number
  /** null: chưa trả lời. */
  outcome: Outcome | null
  /** null: tắt tính giờ. */
  left: number | null
  held: boolean
  speaking: boolean
  /** Bỏ trống khi máy không đọc được. */
  onSpeak?: () => void
  ref?: Ref<HTMLDivElement>
}

/** Phần trên của một câu: vạch giờ, hình theo từng bước, rồi câu chuyện. Nơi dùng gắn key theo số câu. */
export function QuestionView({ prompt, phase, number, total, outcome, left, held, speaking, onSpeak, ref }: QuestionViewProps) {
  // Chưa đúng thì mở nghĩa sẵn; người học đã tự bấm thì theo người học.
  const [toggled, setToggled] = useState<boolean | null>(null)
  const answered = phase === 'feedback'

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`Câu ${number} trên ${total}`}
      tabIndex={-1}
      data-testid="quick-question"
      data-prompt={prompt.id}
      data-phase={phase}
      className="en-card-in flex flex-1 flex-col gap-4 outline-none"
    >
      {left !== null && phase !== 'listen' && <TimerBar left={left} timedOut={outcome === 'timeout'} held={held} />}
      {/* Cùng một hình đi qua cả ba bước nên màu chuyển êm thay vì nháy. */}
      <Stage sounding={phase === 'listen' || speaking} warm={!answered && left !== null && left <= WARN_MS} outcome={outcome} />
      {phase === 'listen' ? (
        <p className="sr-only">Đang đọc câu</p>
      ) : (
        // Câu chuyện nằm sát khu đáp như khung chat, để mắt không phải chạy từ đầu xuống chân màn hình.
        <div className="flex flex-col gap-4">
          <ChatBubble
            side="them"
            line={prompt.heard}
            showVi={answered && (toggled ?? outcome !== 'right')}
            onToggleVi={answered ? () => setToggled(!(toggled ?? outcome !== 'right')) : undefined}
            onSpeak={onSpeak}
            speaking={speaking}
          />
          {answered && <ChatBubble side="you" line={prompt.reply} showVi />}
        </div>
      )}
    </div>
  )
}
