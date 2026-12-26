import { describe, expect, it } from 'vitest'
import { isJournalPath, journalPaths } from '@/modules/journal/paths'

describe('journalPaths', () => {
  it('dựng đường dẫn của module', () => {
    expect(journalPaths.today()).toBe('/journal')
    expect(journalPaths.day('2026-12-27')).toBe('/journal/2026-12-27')
    expect(journalPaths.calendar()).toBe('/journal/calendar')
    expect(journalPaths.calendar('2026-11')).toBe('/journal/calendar?month=2026-11')
  })

  it('chỉ nhận đường dẫn trong module làm chỗ quay về', () => {
    expect(['/journal', '/journal/2026-12-27', '/journal/calendar?month=2026-11'].every(isJournalPath)).toBe(true)
    expect(['/journalx', '/bill-split', 'https://evil.example/journal', '//evil.example'].some(isJournalPath)).toBe(false)
  })
})
