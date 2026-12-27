/**
 * Query key của React Query, mọi key bắt đầu bằng ['places'] để xóa cả module chỉ với một lệnh.
 * Token nằm trong key chỉ ở bộ nhớ, không ghi ra đâu.
 */
export const placesKeys = {
  all: ['places'] as const,
  list: (token: string) => ['places', 'list', token] as const,
  /** Mọi query tóm tắt danh sách, dùng để làm mới hàng loạt sau khi ghi. */
  summaries: () => ['places', 'summaries'] as const,
  /** Key theo tập token, sắp xếp để cùng một tập luôn ra cùng một key dù thứ tự "gần đây" thay đổi. */
  summariesFor: (tokens: readonly string[]) => ['places', 'summaries', [...tokens].sort()] as const,
  /** Hỏi server về các thao tác đang chờ; signature đổi khi tập thao tác đang chờ đổi. */
  recovery: (scope: string, signature: string) => ['places', 'recovery', scope, signature] as const,
} as const
