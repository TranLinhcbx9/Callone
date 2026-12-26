import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Word } from '@/modules/english/domain/types'
import { Button } from '@/shared/ui/button'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'

export interface WordDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  word: Word
  statusText: string
  onSpeak?: () => void
  /** Nút nào có callback thì hiện. */
  onSkip?: () => void
  onRelearn?: () => void
  onEdit?: () => void
  onDelete?: () => void
}

/** Chi tiết một từ trong kho. */
export function WordDialog({ open, onOpenChange, word, statusText, onSpeak, onSkip, onRelearn, onEdit, onDelete }: WordDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={<span lang="en">{word.en}</span>}
      description={word.vi}
      size="sm"
      initialFocus="content"
    >
      <div className="flex flex-col gap-4 pb-2">
        <div className="flex items-center gap-3">
          {onSpeak && <SpeakButton onClick={onSpeak} />}
          <p className="text-small text-muted-foreground">{statusText}</p>
        </div>
        {word.example && (
          <div className="rounded-lg bg-muted px-3 py-2.5">
            <p lang="en" className="text-body">
              {word.example}
            </p>
            {word.exampleVi && <p className="mt-1 text-small text-muted-foreground">{word.exampleVi}</p>}
          </div>
        )}
        <div className="flex flex-col gap-2">
          {onSkip && (
            <Button variant="outline" onClick={onSkip}>
              Biết rồi, bỏ qua
            </Button>
          )}
          {onRelearn && (
            <Button variant="outline" onClick={onRelearn}>
              Học lại từ đầu
            </Button>
          )}
          {onEdit && (
            <Button variant="outline" onClick={onEdit}>
              Sửa
            </Button>
          )}
          {onDelete && (
            <Button variant="destructive" onClick={onDelete}>
              Xóa từ
            </Button>
          )}
        </div>
      </div>
    </ResponsiveDialog>
  )
}
