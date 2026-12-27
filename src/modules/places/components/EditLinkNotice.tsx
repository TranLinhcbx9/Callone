import { KeyRoundIcon } from 'lucide-react'
import { EditLinkActions, type EditLinkActionsProps } from '@/modules/places/components/EditLinkActions'

export type EditLinkNoticeProps = Omit<EditLinkActionsProps, 'disabled'>

/**
 * Lời nhắc trên trang của chủ, hiện cho tới khi link sửa đã được chép hoặc gửi đi (trang quyết định lúc ẩn). Đường
 * dẫn trang của chủ không chứa khóa, và Safari xóa dữ liệu sau 7 ngày không mở: link đã cất là đường vào duy nhất.
 */
export function EditLinkNotice(props: EditLinkNoticeProps) {
  return (
    <section aria-label="Giữ link sửa này" className="flex flex-col gap-3 rounded-xl border border-border bg-warning-soft p-4">
      <div className="flex items-start gap-3">
        <KeyRoundIcon className="mt-0.5 size-5 shrink-0 text-warning" aria-hidden="true" />
        <div className="min-w-0">
          <h2 className="text-body leading-snug font-semibold">Giữ link sửa này</h2>
          <p className="mt-0.5 text-small">
            Mất link sửa là mất quyền sửa, không lấy lại được. Cất nó vào chỗ chỉ mình bạn mở được.
          </p>
        </div>
      </div>
      <EditLinkActions {...props} />
    </section>
  )
}
