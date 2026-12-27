import { useEffect, useRef, useState } from 'react'
import { CheckIcon, RefreshCwIcon, ShareIcon } from 'lucide-react'
import { EditLinkActions, type EditLinkSavedBy } from '@/modules/places/components/EditLinkActions'
import { canShareNatively, shareNatively } from '@/modules/places/components/share'
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard'
import { CopyButton } from '@/shared/ui/CopyButton'
import { Notice } from '@/shared/ui/Notice'
import { ResponsiveDialog } from '@/shared/ui/ResponsiveDialog'
import { Spinner } from '@/shared/ui/Spinner'
import { Button } from '@/shared/ui/button'

type LinkKind = 'view' | 'edit'

const ROTATE_TEXT: Record<LinkKind, { title: string; description: string; hint: string }> = {
  view: {
    title: 'Đổi link xem',
    description: 'Link xem cũ sẽ không mở được nữa. Bạn cần gửi lại link mới cho bạn bè.',
    hint: 'Link xem cũ hết dùng.',
  },
  edit: {
    title: 'Đổi link sửa',
    description: 'Cả link sửa lẫn link xem cũ sẽ không mở được nữa. Nhớ cất link sửa mới và gửi lại link xem.',
    hint: 'Đổi cả hai link.',
  },
}

export interface ShareDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  listTitle: string
  /** shareLink(origin, viewToken) */
  viewUrl: string
  /** shareLink(origin, token sửa) */
  editUrl: string
  onRotateView: () => void
  onRotateEdit: () => void
  isRotatingView?: boolean
  isRotatingEdit?: boolean
  /** Link sửa đã được chép hoặc gửi đi: thôi nhắc "Giữ link sửa". */
  onEditLinkSaved?: (how: EditLinkSavedBy) => void
  /** Ép hiện hoặc ẩn nút gửi. Mặc định chỉ hiện trên máy cảm ứng có hộp chia sẻ. */
  canShare?: boolean
}

/**
 * Menu chia sẻ của chủ. Gửi link xem là việc chính; link sửa nằm tách riêng kèm cảnh báo; đổi link nào cũng hỏi lại.
 */
export function ShareDialog({
  open,
  onOpenChange,
  listTitle,
  viewUrl,
  editUrl,
  onRotateView,
  onRotateEdit,
  isRotatingView,
  isRotatingEdit,
  onEditLinkSaved,
  canShare = canShareNatively(),
}: ShareDialogProps) {
  // Giữ loại link sau khi đóng hộp hỏi lại, để chữ không đổi giữa lúc hộp đang trượt đi.
  const [confirm, setConfirm] = useState<{ open: boolean; kind: LinkKind }>({ open: false, kind: 'view' })
  const { copied, copy } = useCopyToClipboard()
  const rotating = Boolean(isRotatingView || isRotatingEdit)
  const closeConfirm = () => setConfirm((current) => ({ ...current, open: false }))

  // ResponsiveDialog không biết nút nào đã mở nó, nên đóng hộp hỏi lại là focus rơi ra body: tự trả về nút vừa bấm.
  const askedFrom = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    if (!confirm.open) askedFrom.current?.focus()
  }, [confirm.open])

  async function sendViewLink() {
    const result = await shareNatively({ title: listTitle, text: `Quán ăn: ${listTitle}`, url: viewUrl })
    // Hộp chia sẻ bị chặn (WebView cũ): chép link để người dùng tự dán.
    if (result === 'failed') await copy(viewUrl)
  }

  const rotateButton = (kind: LinkKind, busy: boolean | undefined) => (
    <div className="flex flex-wrap items-center gap-x-2">
      <Button
        type="button"
        variant="ghost"
        className="-ml-3 text-muted-foreground aria-disabled:pointer-events-none aria-disabled:opacity-50"
        // aria-disabled chứ không disabled: khóa thật thì nút mất luôn focus vừa được trả về.
        aria-disabled={rotating}
        onClick={(event) => {
          if (rotating) return
          askedFrom.current = event.currentTarget
          setConfirm({ open: true, kind })
        }}
      >
        {busy ? <Spinner /> : <RefreshCwIcon />}
        {ROTATE_TEXT[kind].title}
      </Button>
      <span className="text-caption text-muted-foreground">{ROTATE_TEXT[kind].hint}</span>
    </div>
  )

  return (
    <ResponsiveDialog
      open={open}
      onOpenChange={onOpenChange}
      dismissible={!rotating}
      initialFocus="content"
      title="Chia sẻ danh sách"
      description={<span className="[overflow-wrap:anywhere]">{listTitle}</span>}
    >
      <div className="flex flex-col gap-4">
        <section className="flex flex-col gap-2">
          <h3 className="text-body leading-snug font-semibold">Link xem</h3>
          <p className="text-small text-muted-foreground">
            Bạn bè chỉ xem được quán đã ăn và không ẩn, không sửa được gì.
          </p>
          <div className="flex min-h-11 items-center gap-1 rounded-lg border border-border bg-muted/60 pr-0.5 pl-3">
            <span data-testid="view-link" className="min-w-0 flex-1 truncate text-small text-muted-foreground">
              {viewUrl}
            </span>
            {canShare && (
              <CopyButton
                iconOnly
                value={viewUrl}
                label="Sao chép link xem"
                variant="ghost"
                size="icon"
                disabled={rotating}
              />
            )}
          </div>
          {canShare ? (
            <Button type="button" size="lg" disabled={rotating} onClick={sendViewLink}>
              {copied ? <CheckIcon /> : <ShareIcon />}
              {copied ? 'Đã chép link xem' : 'Gửi link xem'}
            </Button>
          ) : (
            <CopyButton value={viewUrl} label="Sao chép link xem" variant="default" size="lg" disabled={rotating} />
          )}
        </section>

        <section className="flex flex-col gap-2 border-t border-border pt-4">
          <h3 className="text-body leading-snug font-semibold">Link sửa của bạn</h3>
          <Notice tone="warning">Ai có link này đều sửa và xóa được danh sách. Đừng gửi cho bạn bè.</Notice>
          <EditLinkActions
            editUrl={editUrl}
            listTitle={listTitle}
            onSaved={onEditLinkSaved}
            canShare={canShare}
            disabled={rotating}
          />
        </section>

        <section aria-label="Đổi link" className="flex flex-col items-start border-t border-border pt-2">
          {rotateButton('view', isRotatingView)}
          {rotateButton('edit', isRotatingEdit)}
        </section>
      </div>

      <ResponsiveDialog
        open={confirm.open}
        onOpenChange={(next) => {
          if (!next) closeConfirm()
        }}
        size="sm"
        title={`${ROTATE_TEXT[confirm.kind].title}?`}
        description={ROTATE_TEXT[confirm.kind].description}
        footer={
          <>
            <Button type="button" variant="outline" onClick={closeConfirm}>
              Hủy
            </Button>
            <Button
              type="button"
              onClick={() => {
                closeConfirm()
                if (confirm.kind === 'view') onRotateView()
                else onRotateEdit()
              }}
            >
              Đổi link
            </Button>
          </>
        }
      />
    </ResponsiveDialog>
  )
}
