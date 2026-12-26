/** Dữ liệu giả cho mockup Nhật ký. */
export const JOURNAL_TODAY = '2026-12-26'
export const JOURNAL_ACCOUNT = 'ban@gmail.com'

export interface JournalBlock {
  time: string
  text: string
}

export const JOURNAL_BLOCKS: JournalBlock[] = [
  { time: '07:45', text: 'Dậy sớm đi bộ một vòng hồ. Trời lạnh mà dễ chịu.' },
  { time: '12:10', text: 'Trưa ăn bún chả với mấy đứa cùng nhóm. Cả bọn bàn chuyện Tết, chưa gì đã thấy háo hức.' },
]

export const JOURNAL_DRAFT = 'Chiều nay gỡ xong cái lỗi kẹt cả tuần. Nhẹ cả người.'

export const JOURNAL_DAYS: { date: string; unsaved?: boolean }[] = [
  { date: '2026-12-26' },
  { date: '2026-12-25', unsaved: true },
  { date: '2026-12-23' },
  { date: '2026-12-20' },
  { date: '2026-12-18' },
  { date: '2026-12-14' },
]
