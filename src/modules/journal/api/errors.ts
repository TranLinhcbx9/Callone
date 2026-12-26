import { AppError, getErrorMessage } from '@/shared/lib/errors'

export type JournalErrorCode =
  | 'JN_NOT_CONNECTED'
  | 'JN_AUTH'
  | 'JN_API_DISABLED'
  | 'JN_FORBIDDEN'
  | 'JN_STORAGE_FULL'
  | 'JN_RATE_LIMITED'
  | 'JN_DRIVE'

const JOURNAL_ERROR_MESSAGES: Record<JournalErrorCode, string> = {
  JN_NOT_CONNECTED: 'Chưa kết nối Google Drive.',
  JN_AUTH: 'Phiên đăng nhập Google đã hết hạn. Kết nối lại để tiếp tục.',
  JN_API_DISABLED: 'Google Drive API hoặc Google Docs API chưa được bật trong Google Cloud project.',
  JN_FORBIDDEN: 'Google từ chối quyền vào Drive. Ngắt kết nối rồi kết nối lại.',
  JN_STORAGE_FULL: 'Drive của bạn đã hết dung lượng.',
  JN_RATE_LIMITED: 'Google đang giới hạn tốc độ. Đợi một lát rồi thử lại.',
  JN_DRIVE: 'Google Drive báo lỗi. Thử lại sau ít phút.',
}

export function journalError(code: JournalErrorCode, status?: number): AppError {
  return new AppError({ kind: 'app', code, status })
}

export function isJournalError(error: unknown, code: JournalErrorCode): boolean {
  return error instanceof AppError && error.code === code
}

export function getJournalErrorMessage(error: unknown): string {
  return getErrorMessage(error, JOURNAL_ERROR_MESSAGES)
}

/** Các mã "reason" trong body lỗi của Google API, kiểu cũ (errors[]) lẫn kiểu mới (details[]). */
function reasons(body: unknown): string[] {
  const error = (body as { error?: { errors?: unknown; details?: unknown } } | null)?.error
  const lists = [error?.errors, error?.details].filter(Array.isArray) as { reason?: unknown }[][]
  return lists.flat().flatMap((item) => (typeof item?.reason === 'string' ? [item.reason] : []))
}

/** Lỗi HTTP của Drive và Docs thành mã lỗi của module. */
export function driveError(status: number, body: unknown): AppError {
  if (status === 401) return journalError('JN_AUTH', status)
  const found = reasons(body)
  const has = (...names: string[]) => names.some((name) => found.includes(name))
  if (status === 429 || has('rateLimitExceeded', 'userRateLimitExceeded')) return journalError('JN_RATE_LIMITED', status)
  if (has('accessNotConfigured', 'SERVICE_DISABLED')) return journalError('JN_API_DISABLED', status)
  if (has('storageQuotaExceeded')) return journalError('JN_STORAGE_FULL', status)
  if (status === 403) return journalError('JN_FORBIDDEN', status)
  return journalError('JN_DRIVE', status)
}
