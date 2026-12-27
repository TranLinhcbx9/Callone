import { describe, expect, it } from 'vitest'
import { diffParts } from '@/modules/english/features/listen/domain/diff'

describe('diffParts', () => {
  it.each([
    ['He works here.', 'He worked here.', 'works'],
    ["I can't hear you.", 'I can hear you.', "can't"],
    ['I want to go.', "I won't go.", 'want to'],
    ['Did he call?', 'Did she call?', 'he'],
    ['Price, please.', 'Prize, please.', 'Price'],
    ['I like it.', 'I liked it.', 'like'],
    ["It's fifty.", "It's fifteen.", 'fifty'],
    // Câu kia chèn thêm từ: câu này không có gì riêng để tô.
    ['I like it.', 'I do like it.', ''],
  ])('%s so với %s', (en, other, diff) => {
    const parts = diffParts(en, other)
    expect(parts.diff).toBe(diff)
    expect(parts.before + parts.diff + parts.after).toBe(en)
  })
})
