import { placesPaths } from '@/modules/places/paths'
import type { FormNotice } from '@/modules/places/pages/form/formState'
import { AppLink } from '@/shared/ui/AppLink'
import { Notice, type NoticeProps } from '@/shared/ui/Notice'
import { Button } from '@/shared/ui/button'

interface Content {
  tone: NoticeProps['tone']
  text: string
  /** Nhãn nút bỏ chữ đang có trong form; không có là không có nút. */
  discard?: string
}

function describe(notice: FormNotice, adding: boolean): Content {
  switch (notice.kind) {
    case 'restored':
      return adding
        ? { tone: 'info', text: 'Đã khôi phục phần bạn đang gõ dở.', discard: 'Xóa nháp' }
        : { tone: 'info', text: 'Đã khôi phục phần bạn đang sửa dở.', discard: 'Dùng bản đã lưu' }
    case 'stale':
      return {
        tone: 'warning',
        text: 'Đã khôi phục phần bạn sửa dở, nhưng từ lúc đó quán này đã được sửa ở nơi khác. Xem lại trước khi lưu.',
        discard: 'Dùng bản đã lưu',
      }
    case 'merged':
      return {
        tone: 'warning',
        text: 'Quán này vừa được sửa ở máy khác. Form đã gộp bản mới nhất với phần bạn sửa, xem lại rồi bấm Lưu thay đổi.',
        discard: 'Dùng bản mới nhất',
      }
    case 'conflict':
      return {
        tone: 'warning',
        text: 'Quán này vừa được sửa ở máy khác. Bấm Lưu thay đổi thì nội dung trong form sẽ thay bản đó.',
        discard: 'Dùng bản mới nhất',
      }
    case 'alreadySaved':
      return {
        tone: 'info',
        text: 'Lần bấm trước đã lưu được quán này. Bấm Lưu thay đổi để ghi thêm phần bạn vừa sửa.',
        discard: 'Dùng bản đã lưu',
      }
    case 'splitOff':
      return {
        tone: 'info',
        text: `Lần bấm trước đã lưu quán "${notice.name}". Tên đang nhập khác nên bấm Lưu quán sẽ thêm một quán mới.`,
      }
    case 'moved':
      return {
        tone: 'info',
        text: `Quán "${notice.name}" đã lưu được ở lần trước. Phần bạn gõ thêm đang chờ trong form sửa của quán đó.`,
      }
    case 'deleted':
      return { tone: 'warning', text: 'Quán này đã bị xóa ở máy khác. Bấm Lưu quán nếu muốn thêm lại.' }
  }
}

export interface FormNoticeBarProps {
  notice: FormNotice
  /** Form đang ở chế độ thêm quán mới. */
  adding: boolean
  listId: string
  /** Bỏ chữ trong form, về bản đã lưu (hoặc form trống). */
  onDiscard: () => void
}

/** Dải báo trên đầu form: chữ trong form từ đâu ra, hoặc vì sao lần lưu vừa rồi chưa xong. */
export function FormNoticeBar({ notice, adding, listId, onDiscard }: FormNoticeBarProps) {
  const { tone, text, discard } = describe(notice, adding)

  return (
    <Notice tone={tone} className="mb-6">
      <p className="[overflow-wrap:anywhere]">{text}</p>
      {discard && (
        <Button type="button" variant="outline" className="mt-2 text-foreground" onClick={onDiscard}>
          {discard}
        </Button>
      )}
      {notice.kind === 'moved' && (
        <Button asChild variant="outline" className="mt-2 text-foreground">
          <AppLink href={placesPaths.ownerEdit(listId, notice.placeId)}>Mở quán để sửa tiếp</AppLink>
        </Button>
      )}
    </Notice>
  )
}
