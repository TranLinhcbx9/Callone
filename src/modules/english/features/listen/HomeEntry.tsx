import { HeadphonesIcon } from 'lucide-react'
import { listenPaths } from '@/modules/english/features/listen/paths'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { ListRow } from '@/shared/ui/ListRow'

/** Dòng ở trang chính. Máy không đọc được thì không mời vào bài nghe. */
export function ListenHomeRow() {
  const { supported } = useSpeech()
  if (!supported) return null
  return (
    <ListRow
      href={listenPaths.play()}
      leading={<HeadphonesIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
      title="Luyện nghe"
      subtitle="Nghe rồi chọn hoặc ghép lại câu"
      chevron
    />
  )
}
