import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/input'

export interface TypeQuizProps {
  meaning: string
  hint: string
  /** Câu ví dụ đã đục lỗ. */
  example?: string
  exampleVi?: string
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onGiveUp: () => void
  answered: boolean
}

/** Cho nghĩa, người học tự gõ từ. */
export function TypeQuiz({ meaning, hint, example, exampleVi, value, onChange, onSubmit, onGiveUp, answered }: TypeQuizProps) {
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col items-center gap-2 py-4 text-center">
        <p className="text-small font-medium text-muted-foreground">Từ tiếng Anh nào có nghĩa này?</p>
        <p className="text-headline font-semibold break-words">{meaning}</p>
        {example && (
          <p lang="en" className="text-body">
            {example}
          </p>
        )}
        {exampleVi && <p className="text-small text-muted-foreground">{exampleVi}</p>}
      </div>

      <form
        className="flex flex-col gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        <Field label="Gõ từ tiếng Anh" htmlFor="english-answer" hint={hint}>
          <Input
            id="english-answer"
            lang="en"
            value={value}
            onChange={(event) => onChange(event.target.value)}
            readOnly={answered}
            autoFocus
            autoComplete="off"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            enterKeyHint="done"
          />
        </Field>
        {!answered && (
          <div className="flex gap-2">
            <Button type="button" variant="ghost" onClick={onGiveUp}>
              Không nhớ
            </Button>
            <Button type="submit" className="flex-1">
              Kiểm tra
            </Button>
          </div>
        )}
      </form>
    </div>
  )
}
