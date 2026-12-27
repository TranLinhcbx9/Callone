import { CheckIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export interface ChoiceOption {
  id: string
  label: string
  lang?: string
}

export interface ChoiceQuizProps {
  instruction: string
  /** Chữ đang hỏi. Bỏ trống ở câu nghe. */
  prompt?: string
  promptLang?: string
  onSpeak?: () => void
  speaking?: boolean
  /** Câu nghe: nút phát âm to thay cho chữ. */
  listening?: boolean
  /** "Không nghe được": hiện chữ thay cho âm. */
  onReveal?: () => void
  options: readonly ChoiceOption[]
  answerId: string
  /** null khi chưa chọn. */
  pickedId: string | null
  onPick: (id: string) => void
}

const STYLES = {
  idle: 'border-input bg-card shadow-xs hover:bg-accent',
  right: 'border-positive/40 bg-positive-soft text-positive',
  wrong: 'border-negative/40 bg-negative-soft text-negative',
  rest: 'border-border bg-card opacity-60',
} as const

export function ChoiceQuiz({
  instruction,
  prompt,
  promptLang,
  onSpeak,
  speaking,
  listening,
  onReveal,
  options,
  answerId,
  pickedId,
  onPick,
}: ChoiceQuizProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-3 py-4 text-center">
        <p className="text-small font-medium text-muted-foreground">{instruction}</p>
        {listening ? (
          <>
            {onSpeak && <SpeakButton large speaking={speaking} onClick={onSpeak} />}
            {pickedId === null && onReveal && (
              <Button type="button" variant="link" size="sm" onClick={onReveal}>
                Không nghe được
              </Button>
            )}
          </>
        ) : (
          <div className="flex flex-wrap items-center justify-center gap-2">
            <p lang={promptLang} className="text-headline font-semibold break-words">
              {prompt}
            </p>
            {onSpeak && <SpeakButton speaking={speaking} onClick={onSpeak} />}
          </div>
        )}
      </div>

      <div role="group" aria-label="Lựa chọn" className="flex flex-col gap-2">
        {options.map((option) => {
          const state =
            pickedId === null ? 'idle' : option.id === answerId ? 'right' : option.id === pickedId ? 'wrong' : 'rest'
          return (
            // aria-disabled thay cho disabled để màu đúng sai không bị làm mờ.
            <button
              key={option.id}
              type="button"
              lang={option.lang}
              aria-disabled={pickedId !== null || undefined}
              onClick={() => pickedId === null && onPick(option.id)}
              className={cn(
                'flex min-h-12 w-full items-center justify-between gap-3 rounded-lg border px-4 py-3 text-left text-body font-medium transition-colors duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
                STYLES[state],
                // Chọn sai thì đáp án đúng cũng tô xanh, nhưng chỉ chọn đúng mới nảy.
                state === 'right' && pickedId === answerId && 'en-pop',
                state === 'wrong' && 'en-shake',
              )}
            >
              <span className="min-w-0 break-words">{option.label}</span>
              {state === 'right' && <CheckIcon className="size-5 shrink-0" aria-hidden="true" />}
              {state === 'wrong' && <XIcon className="size-5 shrink-0" aria-hidden="true" />}
            </button>
          )
        })}
      </div>
    </div>
  )
}
