import { ChevronDownIcon } from 'lucide-react'
import { useId, type FormEvent } from 'react'
import '@/modules/english/motion.css'
import { EMPTY_CHECK, hearingWording, type Check } from '@/modules/english/features/speak/components/checkState'
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'
import { judge, type Judgement } from '@/modules/english/features/speak/domain/meaning'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

export interface MeaningCheckProps {
  answers: TurnAnswers
  value?: Check
  onChange: (check: Check) => void
}

const TONES = {
  match: 'en-pop bg-positive-soft text-positive',
  unsure: 'bg-muted text-foreground',
  no: 'bg-warning-soft text-warning',
} as const

function message({ verdict, why }: Judgement): string {
  if (verdict === 'match') return 'Đúng ý rồi'
  if (verdict === 'unsure') return 'Máy không chắc. Bạn so với mấy cách nói này rồi tự quyết nhé.'
  return `Có vẻ lệch ý: ${why}`
}

export function MeaningCheck({ answers, value = EMPTY_CHECK, onChange }: MeaningCheckProps) {
  const inputId = useId()
  const { open, text, result } = value

  const submit = (event: FormEvent) => {
    event.preventDefault()
    onChange({ ...value, result: judge(text, answers) })
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        type="button"
        variant="ghost"
        aria-expanded={open}
        className="justify-between px-2"
        onClick={() => onChange({ ...value, open: !open })}
      >
        {hearingWording(value)}
        <ChevronDownIcon className={cn(open && 'rotate-180')} />
      </Button>
      {open && (
        <form onSubmit={submit} className="en-rise flex gap-2">
          <label htmlFor={inputId} className="sr-only">
            Câu bạn vừa nói
          </label>
          <Input
            id={inputId}
            lang="en"
            value={text}
            maxLength={200}
            autoCapitalize="none"
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            onChange={(event) => onChange({ ...value, text: event.target.value, result: null })}
            onKeyDown={(event) => {
              // Enter để chốt chữ đang gõ dở thì chưa gửi.
              if (event.key === 'Enter' && event.nativeEvent.isComposing) event.preventDefault()
            }}
          />
          <Button type="submit" variant="outline">
            So ý
          </Button>
        </form>
      )}
      <div aria-live="polite">
        {open && result && (
          <div className="flex flex-col gap-1">
            {/* Không dùng cn: nó bỏ text-small khi đứng cạnh màu chữ. */}
            <p className={`rounded-lg px-3 py-2.5 text-small ${TONES[result.verdict]}`}>{message(result)}</p>
            <p className="px-1 text-caption text-muted-foreground">
              Máy so với các ý soạn sẵn, không thật sự hiểu và không chấm phát âm hay ngữ pháp.
            </p>
          </div>
        )}
      </div>
    </div>
  )
}
