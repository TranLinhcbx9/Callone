import { describe, expect, it } from 'vitest'
import { driveError, getJournalErrorMessage, isJournalError, journalError } from '@/modules/journal/api/errors'

describe('driveError', () => {
  it.each([
    [401, {}, 'JN_AUTH'],
    [403, { error: { status: 'PERMISSION_DENIED', details: [{ reason: 'SERVICE_DISABLED' }] } }, 'JN_API_DISABLED'],
    [403, { error: { errors: [{ reason: 'accessNotConfigured' }] } }, 'JN_API_DISABLED'],
    [403, { error: { errors: [{ reason: 'storageQuotaExceeded' }] } }, 'JN_STORAGE_FULL'],
    [403, { error: { errors: [{ reason: 'userRateLimitExceeded' }] } }, 'JN_RATE_LIMITED'],
    [429, null, 'JN_RATE_LIMITED'],
    [403, null, 'JN_FORBIDDEN'],
    [500, null, 'JN_DRIVE'],
  ])('HTTP %i %o là %s', (status, body, code) => {
    expect(driveError(status, body).code).toBe(code)
  })

  it('có câu báo tiếng Việt cho từng mã', () => {
    expect(getJournalErrorMessage(journalError('JN_STORAGE_FULL'))).toBe('Drive của bạn đã hết dung lượng.')
    expect(isJournalError(journalError('JN_AUTH'), 'JN_AUTH')).toBe(true)
  })
})
