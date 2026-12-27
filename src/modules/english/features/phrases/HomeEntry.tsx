import { MessageSquareQuoteIcon } from 'lucide-react'
import { ALL_PHRASES } from '@/modules/english/features/phrases/content/library'
import { phrasesSlice } from '@/modules/english/features/phrases/data/phrases'
import { duePhrases } from '@/modules/english/features/phrases/domain/phraseToday'
import { phrasesPaths } from '@/modules/english/features/phrases/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useToday } from '@/modules/english/hooks/useToday'
import { ListRow } from '@/shared/ui/ListRow'

/** Dòng vào Mẫu câu ở trang chính. Nơi dùng bọc trong ListGroup. */
export function PhrasesHomeRow() {
  const progress = useSlice(phrasesSlice)
  const today = useToday()
  const due = duePhrases(ALL_PHRASES, progress, today).length

  return (
    <ListRow
      href={phrasesPaths.list()}
      leading={<MessageSquareQuoteIcon className="size-5 text-muted-foreground" />}
      title="Mẫu câu"
      // Câu giới thiệu dài: cho xuống dòng, không cắt trên điện thoại hẹp.
      subtitle={
        due > 0 ? `${due} câu cần ôn` : <span className="whitespace-normal">Ghép câu, rồi tự nói. 5 câu mới mỗi ngày</span>
      }
      chevron
    />
  )
}
