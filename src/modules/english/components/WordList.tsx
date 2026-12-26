import type { Word, WordStatus } from '@/modules/english/domain/types'
import { Badge } from '@/shared/ui/badge'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'

const STATUS = {
  new: { label: 'Mới', variant: 'secondary' },
  learning: { label: 'Đang học', variant: 'soft' },
  mastered: { label: 'Đã thuộc', variant: 'positive' },
  known: { label: 'Bỏ qua', variant: 'outline' },
} as const

export interface WordListProps {
  rows: readonly { word: Word; status: WordStatus }[]
  label: string
  onSelect: (id: string) => void
}

export function WordList({ rows, label, onSelect }: WordListProps) {
  return (
    <ListGroup aria-label={label}>
      {rows.map(({ word, status }) => (
        <ListRow
          key={word.id}
          title={<span lang="en">{word.en}</span>}
          subtitle={word.vi}
          trailing={<Badge variant={STATUS[status].variant}>{STATUS[status].label}</Badge>}
          onClick={() => onSelect(word.id)}
        />
      ))}
    </ListGroup>
  )
}
