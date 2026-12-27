import { ZapIcon } from 'lucide-react'
import { quickSlice } from '@/modules/english/features/quick/data/quick'
import { quickPaths } from '@/modules/english/features/quick/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { ListRow } from '@/shared/ui/ListRow'

/** Dòng Phản xạ ở trang chính. Chỉ đọc dữ liệu trên máy, không kéo nội dung câu vào trang chính. */
export function QuickHomeRow() {
  const { best } = useSlice(quickSlice)
  return (
    <ListRow
      href={quickPaths.play()}
      leading={<ZapIcon className="size-5 text-muted-foreground" aria-hidden="true" />}
      title="Phản xạ"
      subtitle={best > 0 ? `Kỷ lục ${best}/10` : 'Nghe một câu, đáp trong 10 giây'}
      chevron
    />
  )
}
