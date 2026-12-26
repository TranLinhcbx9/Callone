/** Query key của React Query, mọi key bắt đầu bằng ['journal'] để xóa cả module chỉ với một lệnh. */
export const journalKeys = {
  all: ['journal'] as const,
  account: () => ['journal', 'account'] as const,
  day: (date: string) => ['journal', 'day', date] as const,
  entries: () => ['journal', 'entries'] as const,
  save: (date: string) => ['journal', 'save', date] as const,
} as const
