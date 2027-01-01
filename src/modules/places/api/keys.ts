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
  /** Mọi query hồ sơ công khai, làm mới sau khi ghi. */
  public: () => ['places', 'public'] as const,
  publicProfiles: () => ['places', 'public', 'all'] as const,
  publicProfile: (userId: string) => ['places', 'public', userId] as const,
  /** Theo id tài khoản, để người sau không thấy cache của người trước. */
  profile: (accountId: string) => ['places', 'profile', accountId] as const,
  myListsAll: () => ['places', 'mine'] as const,
  myLists: (accountId: string) => ['places', 'mine', accountId] as const,
  /** Hỏi server về các thao tác đang chờ; signature đổi khi tập thao tác đang chờ đổi. */
  recovery: (scope: string, signature: string) => ['places', 'recovery', scope, signature] as const,
} as const
