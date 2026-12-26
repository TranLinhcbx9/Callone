import { WORD_LIMITS, type OwnWordErrors, type OwnWordInput } from '@/modules/english/domain/words'
import { Button } from '@/shared/ui/button'
import { Field } from '@/shared/ui/Field'
import { Input } from '@/shared/ui/input'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'

export interface WordFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  values: OwnWordInput
  errors: OwnWordErrors
  onChange: (patch: Partial<OwnWordInput>) => void
  onSubmit: () => void
}

const FIELDS = [
  { key: 'en', id: 'word-en', label: 'Tiếng Anh', lang: 'en', max: WORD_LIMITS.en, optional: false },
  { key: 'vi', id: 'word-vi', label: 'Nghĩa tiếng Việt', lang: 'vi', max: WORD_LIMITS.vi, optional: false },
  { key: 'example', id: 'word-example', label: 'Câu ví dụ', lang: 'en', max: WORD_LIMITS.example, optional: true },
  { key: 'exampleVi', id: 'word-example-vi', label: 'Nghĩa của câu ví dụ', lang: 'vi', max: WORD_LIMITS.example, optional: true },
] as const

export function WordFormDialog({ open, onOpenChange, title, values, errors, onChange, onSubmit }: WordFormDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={title}
      description="Từ bạn thêm được học trước các từ soạn sẵn."
      footer={
        <>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Hủy
          </Button>
          <Button type="submit" form="english-word-form">
            Lưu
          </Button>
        </>
      }
    >
      <form
        id="english-word-form"
        className="flex flex-col gap-4 pb-2"
        onSubmit={(event) => {
          event.preventDefault()
          onSubmit()
        }}
      >
        {FIELDS.map((field) => (
          <Field key={field.key} label={field.label} htmlFor={field.id} error={errors[field.key]} optional={field.optional}>
            <Input
              id={field.id}
              lang={field.lang}
              maxLength={field.max}
              value={values[field.key] ?? ''}
              onChange={(event) => onChange({ [field.key]: event.target.value })}
              aria-invalid={Boolean(errors[field.key])}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={field.lang === 'vi'}
            />
          </Field>
        ))}
      </form>
    </ResponsiveDialog>
  )
}
