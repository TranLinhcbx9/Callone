import { useState } from 'react'
import { CheckIcon, CopyIcon, SendIcon } from 'lucide-react'
import { canShareNatively, shareNatively } from '@/modules/places/components/share'
import { useCopyToClipboard } from '@/shared/hooks/useCopyToClipboard'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'

/** Link sửa đã ra khỏi app bằng cách nào. */
export type EditLinkSavedBy = 'copied' | 'shared'

export interface EditLinkActionsProps {
  /** Link đầy đủ, có khóa sửa. */
  editUrl: string
  listTitle: string
  /** Chỉ gọi khi chép hoặc gửi thành công: từ lúc đó mới được thôi nhắc "Giữ link sửa". */
  onSaved?: (how: EditLinkSavedBy) => void
  /** Ép hiện hoặc ẩn nút gửi. Mặc định chỉ hiện trên máy cảm ứng có hộp chia sẻ. */
  canShare?: boolean
  disabled?: boolean
}

/**
 * Hai cách cất link sửa. Link không hiện lên màn hình (ảnh chụp màn hình gửi bạn bè không được lộ quyền sửa), trừ
 * khi trình duyệt không cho chép, lúc đó phải để người dùng tự chép tay.
 */
export function EditLinkActions({
  editUrl,
  listTitle,
  onSaved,
  canShare = canShareNatively(),
  disabled,
}: EditLinkActionsProps) {
  const { copied, copy } = useCopyToClipboard()
  const [copyFailed, setCopyFailed] = useState(false)

  async function copyLink() {
    const ok = await copy(editUrl)
    setCopyFailed(!ok)
    if (ok) onSaved?.('copied')
  }

  async function sendToSelf() {
    const result = await shareNatively({
      title: listTitle,
      text: `Link sửa danh sách "${listTitle}", giữ riêng cho mình`,
      url: editUrl,
    })
    if (result === 'shared') onSaved?.('shared')
    else if (result === 'failed') await copyLink()
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" className="flex-1" disabled={disabled} onClick={copyLink}>
          {copied ? <CheckIcon className="text-positive" /> : <CopyIcon />}
          {copied ? 'Đã chép' : 'Sao chép link sửa'}
        </Button>
        {canShare && (
          <Button type="button" variant="outline" className="flex-1" disabled={disabled} onClick={sendToSelf}>
            <SendIcon />
            Gửi cho chính mình
          </Button>
        )}
      </div>
      {copyFailed && (
        <>
          <p role="alert" className="text-small text-destructive">
            Không chép được. Nhấn giữ vào link bên dưới để chép.
          </p>
          <Input readOnly value={editUrl} aria-label="Link sửa" onFocus={(event) => event.currentTarget.select()} />
        </>
      )}
    </div>
  )
}
