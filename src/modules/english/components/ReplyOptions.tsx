import { useId, useState, type CSSProperties, type MouseEvent } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import type { Choice } from '@/modules/english/content/reply'
import { cn } from '@/shared/lib/utils'

export interface ReplyOptionsProps {
  choices: readonly Choice[]
  /** Chữ tiếng Anh của những câu sai đã bấm. */
  wrongPicked: readonly string[]
  /** true: hiện câu đúng và khóa cả nhóm. */
  solved: boolean
  onPick: (choice: Choice, event: MouseEvent) => void
}

const STYLES = {
  idle: 'border-input bg-card shadow-xs hover:bg-accent',
  right: 'border-positive/40 bg-positive-soft text-positive',
  wrong: 'border-negative/40 bg-negative-soft text-negative',
  rest: 'border-border bg-card opacity-60',
} as const

/** Các câu đáp để chọn. Câu sai đã bấm thì khóa và nói lý do ngay dưới chính nó. */
export function ReplyOptions({ choices, wrongPicked, solved, onPick }: ReplyOptionsProps) {
  const baseId = useId()
  // Chỉ props thì không biết lần bấm cuối đúng hay sai (chọn sai một lần rồi khóa luôn cũng là solved),
  // nên nhớ lại để đọc và nảy cho đúng. Kèm cả nhóm câu, vì hai lượt có thể có chung một câu.
  const set = choices.map((choice) => choice.en).join('\n')
  const [last, setLast] = useState<{ set: string; choice: Choice } | null>(null)
  const picked = last?.set === set ? last.choice : null
  // Nơi dùng có thể bỏ qua cú chạm (bấm đúp), nên chỉ tin lần bấm khi props đã đổi theo.
  const gotIt = solved && picked?.correct === true
  const missed = picked && !picked.correct && wrongPicked.includes(picked.en) ? picked : null
  const answer = choices.find((choice) => choice.correct)

  return (
    <div>
      <div role="group" aria-label="Câu đáp" className="flex flex-col gap-2">
        {choices.map((choice, index) => {
          const wrong = !choice.correct && wrongPicked.includes(choice.en)
          const state = wrong ? 'wrong' : solved ? (choice.correct ? 'right' : 'rest') : 'idle'
          const locked = wrong || solved
          const whyId = wrong && choice.why ? `${baseId}-${index}` : undefined
          return (
            <div key={choice.en} className="en-rise" style={{ '--i': index } as CSSProperties}>
              <div
                className={cn(
                  'rounded-lg border transition-colors duration-150',
                  STYLES[state],
                  wrong && 'en-shake',
                  state === 'right' && gotIt && 'en-pop',
                )}
              >
                {/* aria-disabled thay cho disabled để màu không bị làm mờ và focus không bị mất. */}
                <button
                  type="button"
                  aria-disabled={locked || undefined}
                  aria-describedby={whyId}
                  onClick={(event) => {
                    if (locked) return
                    setLast({ set, choice })
                    onPick(choice, event)
                  }}
                  className={cn(
                    'flex min-h-12 w-full items-center justify-between gap-3 rounded-lg px-4 py-2.5 text-left text-body font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
                    whyId && 'pb-1',
                  )}
                >
                  <span lang="en" className="min-w-0 break-words">
                    {choice.en}
                  </span>
                  {state === 'right' && <CheckIcon className="size-5 shrink-0" aria-hidden="true" />}
                  {state === 'wrong' && <XIcon className="size-5 shrink-0" aria-hidden="true" />}
                </button>
                {whyId && (
                  <p id={whyId} className="px-4 pb-3 text-small text-foreground/85">
                    {choice.why}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <p role="status" className="sr-only">
        {gotIt && 'Đúng'}
        {missed && `Chưa đúng. ${missed.why ?? ''}`}
        {missed && solved && answer && (
          <>
            {' '}
            Câu đúng: <span lang="en">{answer.en}</span>
          </>
        )}
      </p>
    </div>
  )
}
