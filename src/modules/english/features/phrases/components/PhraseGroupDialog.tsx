import { PhraseList } from '@/modules/english/features/phrases/components/PhraseList'
import type { PhraseGroup } from '@/modules/english/features/phrases/content/library'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'

export interface PhraseGroupDialogProps {
  group: PhraseGroup
  /** Tách khỏi group để nội dung không biến mất khi hộp thoại đang đóng dần. */
  open: boolean
  onOpenChange: (open: boolean) => void
  speakingId: string | null
  onSpeak?: (en: string) => void
}

export function PhraseGroupDialog({ group, open, onOpenChange, speakingId, onSpeak }: PhraseGroupDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      title={group.title}
      initialFocus="content"
      // Ngăn kéo trên điện thoại đã tự cuộn, chỉ hộp thoại máy tính cần giới hạn chiều cao.
      bodyClassName="md:max-h-[60dvh] md:overflow-y-auto"
    >
      <div className="flex flex-col gap-4">
        {group.sections.map((section, index) => (
          <section key={section.title ?? index} className="flex flex-col gap-2">
            {section.title && <h3 className="px-1 text-small font-medium text-muted-foreground">{section.title}</h3>}
            <PhraseList
              label={section.title ?? group.title}
              phrases={section.phrases}
              speakingId={speakingId}
              onSpeak={onSpeak}
            />
          </section>
        ))}
      </div>
    </ResponsiveDialog>
  )
}
