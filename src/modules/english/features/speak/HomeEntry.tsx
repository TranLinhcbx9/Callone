import { MicIcon } from 'lucide-react'
import { IconTile } from '@/modules/english/components/IconTile'
import { speakPaths } from '@/modules/english/features/speak/paths'
import { ListRow } from '@/shared/ui/ListRow'

/** Dòng Luyện nói ở trang chính. Không import nội dung. */
export function SpeakHomeRow() {
  return (
    <ListRow
      href={speakPaths.list()}
      leading={<IconTile icon={MicIcon} hue={18} />}
      title="Luyện nói"
      subtitle="Nói chuyện với máy, nghe lại giọng mình"
      chevron
    />
  )
}
