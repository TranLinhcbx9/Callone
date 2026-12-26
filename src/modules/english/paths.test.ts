import { describe, expect, it } from 'vitest'
import { englishPaths, parseMode } from '@/modules/english/paths'

describe('đường dẫn module Học tiếng Anh', () => {
  it('bài hôm nay không cần tham số, hai kiểu còn lại ghi vào ?mode', () => {
    expect(englishPaths.home()).toBe('/english')
    expect(englishPaths.learn()).toBe('/english/learn')
    expect(englishPaths.learn('more')).toBe('/english/learn?mode=more')
    expect(englishPaths.learn('practice')).toBe('/english/learn?mode=practice')
    expect(englishPaths.words()).toBe('/english/words')
    expect(englishPaths.list('food')).toBe('/english/words/food')
  })

  it('mode lạ trên URL coi như bài hôm nay', () => {
    expect(parseMode('more')).toBe('more')
    expect(parseMode('practice')).toBe('practice')
    expect(parseMode('xyz')).toBe('today')
    expect(parseMode(null)).toBe('today')
  })
})
