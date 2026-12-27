import { describe, expect, it } from 'vitest'
import { duplicatePrompts, missingIds, problemsOfPhrase, problemsOfVietnamese } from '@/modules/english/content/check'
import { CORE_PHRASES, CORE_SECTIONS } from '@/modules/english/features/phrases/content/core'
import { ALL_PHRASES } from '@/modules/english/features/phrases/content/library'
import { RELEASED_CORE_PHRASE_IDS } from '@/modules/english/features/phrases/content/released'
import { normalizeSentence } from '@/modules/english/domain/tiles'

describe('gói câu cứu cánh', () => {
  it('có 8 mục, mỗi mục 5 câu', () => {
    expect(CORE_SECTIONS.map((section) => section.phrases.length)).toEqual(Array(8).fill(5))
    expect(CORE_PHRASES).toHaveLength(40)
    expect(CORE_SECTIONS.flatMap((section) => problemsOfVietnamese(section.title))).toEqual([])
  })

  it('id duy nhất và bắt đầu bằng core/', () => {
    const ids = CORE_PHRASES.map((phrase) => phrase.id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.filter((id) => !id.startsWith('core/'))).toEqual([])
  })

  it('từng câu đạt luật soạn', () => {
    expect(CORE_PHRASES.flatMap(problemsOfPhrase)).toEqual([])
  })

  it('không trùng câu, alt khác câu chính', () => {
    const english = CORE_PHRASES.map((phrase) => normalizeSentence(phrase.en))
    expect(new Set(english).size).toBe(english.length)
    const same = CORE_PHRASES.filter((phrase) =>
      (phrase.alt ?? []).some((alt) => normalizeSentence(alt) === normalizeSentence(phrase.en)),
    )
    expect(same.map((phrase) => phrase.id)).toEqual([])
  })

  it('cue và vi không trùng trên mọi mẫu câu', () => {
    expect(duplicatePrompts(ALL_PHRASES)).toEqual([])
  })

  it('id đã phát hành còn đủ, id hiện có đều đã ghi vào released', () => {
    const ids = CORE_PHRASES.map((phrase) => phrase.id)
    expect(missingIds(RELEASED_CORE_PHRASE_IDS, ids)).toEqual([])
    expect(missingIds(ids, RELEASED_CORE_PHRASE_IDS)).toEqual([])
  })
})
