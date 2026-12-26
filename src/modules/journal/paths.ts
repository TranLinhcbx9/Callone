/** Đường dẫn của module. Trang gốc cũng là redirect URI của Google, nên đổi nó thì phải sửa cả cấu hình OAuth. */
export const journalPaths = {
  today: () => '/journal',
  day: (date: string) => `/journal/${date}`,
  calendar: (month?: string) => (month ? `/journal/calendar?month=${month}` : '/journal/calendar'),
} as const

/** Chỉ quay về trang trong module sau khi đăng nhập, không theo địa chỉ lạ đọc từ localStorage. */
export function isJournalPath(path: string): boolean {
  return /^\/journal($|[/?])/.test(path)
}
