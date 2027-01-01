import { memberInitial } from '@/shared/ui/avatarUtils'
import { Avatar, AvatarFallback, AvatarImage } from '@/shared/ui/avatar'

/** Ảnh đại diện Google, không có hoặc tải lỗi thì hiện chữ cái đầu của tên. */
export function ProfileAvatar({ name, avatarUrl }: { name: string; avatarUrl: string | null }) {
  return (
    <Avatar size="lg" aria-hidden="true">
      {avatarUrl?.startsWith('https://') && <AvatarImage src={avatarUrl} alt="" referrerPolicy="no-referrer" />}
      <AvatarFallback>{memberInitial(name)}</AvatarFallback>
    </Avatar>
  )
}
