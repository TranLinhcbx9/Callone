import { describe, expect, it } from 'vitest'
import { findSituation } from '@/modules/english/content/situations'
import { durationMs, PLAY_GAP_MS, playlistOf } from '@/modules/english/features/speak/domain/playlist'

const coffee = findSituation('coffee')!
const directions = findSituation('directions')!

describe('playlistOf', () => {
  it('lượt không có bản ghi thì đọc câu mẫu và đánh dấu, cuối là câu kết', () => {
    const items = playlistOf(coffee, (turn) => turn !== 1)
    expect(items).toHaveLength(13)
    expect(items.slice(0, 4).map((item) => [item.key, item.source, item.model])).toEqual([
      ['partner-0', 'speech', false],
      ['you-0', 'take', false],
      ['partner-1', 'speech', false],
      ['you-1', 'speech', true],
    ])
    expect(items.at(-1)).toMatchObject({ key: 'closing', who: 'closing', turn: 6 })
  })

  it('lượt mở lời trước không có câu của máy', () => {
    expect(playlistOf(directions, () => false)[0]!.key).toBe('you-0')
  })
})

describe('durationMs', () => {
  it('cộng bản ghi, ước lượng câu đọc và khoảng nghỉ', () => {
    const items = playlistOf(coffee, () => true).slice(0, 2)
    expect(durationMs(items, () => 1000)).toBe(items[0]!.text.length * 70 + 1000 + PLAY_GAP_MS)
    expect(durationMs([], () => 0)).toBe(0)
  })
})
