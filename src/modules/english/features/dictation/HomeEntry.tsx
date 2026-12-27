import { NotebookPenIcon } from 'lucide-react'
import { RELEASED_SCENE_IDS } from '@/modules/english/features/dictation/content/released'
import { dictationSlice } from '@/modules/english/features/dictation/data/dictation'
import { dictationPaths } from '@/modules/english/features/dictation/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { ListRow } from '@/shared/ui/ListRow'

/** Dòng ở trang chính. Không import cảnh nào: chỉ cần id đã phát hành để biết có bài đang dở. */
export function DictationHomeRow() {
  const { supported } = useSpeech()
  const { drafts } = useSlice(dictationSlice)
  if (!supported) return null
  const pending = RELEASED_SCENE_IDS.some((id) => Object.hasOwn(drafts, id))
  return (
    <ListRow
      href={dictationPaths.list()}
      leading={<NotebookPenIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
      title="Nghe chép"
      subtitle={pending ? 'Đang chép dở' : 'Nghe cả cảnh, chép lại từng lời'}
      chevron
    />
  )
}
