import { useState } from 'react'
import { toast } from 'sonner'
import { PL_LIMITS } from '@/modules/places/api/contract'
import { describeInvalid, getInvalidDetail, getPlacesErrorMessage } from '@/modules/places/api/errors'
import { charLength, cleanText } from '@/modules/places/domain/text'
import { useRenameList } from '@/modules/places/hooks/useMutations'
import { Field } from '@/shared/ui/Field'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'
import { Spinner } from '@/shared/ui/Spinner'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

const FORM_ID = 'rename-list-form'

/** Chỉ dựng khi hộp mở, nên mỗi lần mở lại bắt đầu từ tên đang có. */
function RenameForm({
  initialName,
  error,
  onChange,
  onSubmit,
}: {
  initialName: string
  error: string | null
  onChange: () => void
  onSubmit: (name: string) => void
}) {
  const [name, setName] = useState(initialName)
  return (
    <form
      id={FORM_ID}
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit(name)
      }}
    >
      <Field label="Tên danh sách" htmlFor="rename-list-name" error={error}>
        <Input
          id="rename-list-name"
          value={name}
          onChange={(event) => {
            setName(event.target.value)
            onChange()
          }}
          onFocus={(event) => event.currentTarget.select()}
          maxLength={PL_LIMITS.listTitle}
          autoComplete="off"
          enterKeyHint="done"
          aria-invalid={error ? true : undefined}
        />
      </Field>
    </form>
  )
}

export interface RenameListDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  token: string
  title: string
}

export function RenameListDialog({ open, onOpenChange, token, title }: RenameListDialogProps) {
  const rename = useRenameList()
  const [error, setError] = useState<string | null>(null)

  function changeOpen(next: boolean) {
    if (!next) setError(null)
    onOpenChange(next)
  }

  function submit(rawName: string) {
    if (rename.isPending) return
    const name = cleanText(rawName)
    if (name === '') {
      setError(describeInvalid({ field: 'title', reason: 'required' }))
      return
    }
    if (charLength(name) > PL_LIMITS.listTitle) {
      setError(describeInvalid({ field: 'title', reason: 'too_long' }))
      return
    }
    if (name === title) {
      changeOpen(false)
      return
    }
    rename.mutate(
      { token, title: name },
      {
        onSuccess: () => {
          changeOpen(false)
          toast.success('Đã đổi tên danh sách')
        },
        onError: (failure) => {
          const invalid = getInvalidDetail(failure)
          if (invalid?.field === 'title') setError(describeInvalid(invalid))
          else toast.error(getPlacesErrorMessage(failure))
        },
      },
    )
  }

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={changeOpen}
      title="Đổi tên danh sách"
      size="sm"
      dismissible={!rename.isPending}
      footer={
        <>
          <Button type="button" variant="outline" disabled={rename.isPending} onClick={() => changeOpen(false)}>
            Hủy
          </Button>
          <Button type="submit" form={FORM_ID} disabled={rename.isPending}>
            {rename.isPending && <Spinner />}
            Lưu
          </Button>
        </>
      }
    >
      <RenameForm initialName={title} error={error} onChange={() => setError(null)} onSubmit={submit} />
    </ResponsiveDialog>
  )
}
