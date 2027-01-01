import { CopyButton } from '@/shared/ui/CopyButton'
import { Notice } from '@/shared/ui/Notice'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'

export interface ProfileShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  profileUrl: string
  /** null: chưa biết chế độ. */
  visibility: 'public' | 'private' | null
}

/** Chia sẻ của danh sách mở bằng tài khoản: không có link xem riêng, chỉ có link hồ sơ. */
export function ProfileShareDialog({ open, onOpenChange, profileUrl, visibility }: ProfileShareDialogProps) {
  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      initialFocus="content"
      title="Chia sẻ hồ sơ"
      description="Người mở link thấy quán đã ăn và không ẩn trong mọi danh sách của bạn."
    >
      {visibility === 'private' ? (
        <Notice tone="warning">Hồ sơ đang riêng tư nên người khác chưa xem được. Bật lại ở trang Quán ăn.</Notice>
      ) : (
        <div className="flex flex-col gap-2">
          <p data-testid="profile-link" className="truncate rounded-lg border border-border bg-muted/60 px-3 py-3 text-small text-muted-foreground">
            {profileUrl}
          </p>
          <CopyButton value={profileUrl} label="Sao chép link hồ sơ" variant="default" size="lg" />
        </div>
      )}
    </ResponsiveDialog>
  )
}
