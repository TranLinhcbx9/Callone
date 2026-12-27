import { describe, expect, it } from 'vitest'
import { findScene, SCENE_LEVELS, SCENES } from '@/modules/english/features/dictation/content'
import { RELEASED_SCENE_IDS } from '@/modules/english/features/dictation/content/released'
import { gradeEach, grade, isFull, looksVietnamese, typedByLine } from '@/modules/english/features/dictation/domain/align'
import { wordsOf } from '@/modules/english/domain/tiles'

describe('các cảnh', () => {
  it('id duy nhất dạng kebab, mọi cảnh đã phát hành và không mất id', () => {
    const ids = SCENES.map((scene) => scene.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ids) expect(id).toMatch(/^[a-z]+(-[a-z]+)*$/)
    expect(RELEASED_SCENE_IDS.filter((id) => !findScene(id))).toEqual([])
    expect([...ids].sort()).toEqual([...RELEASED_SCENE_IDS].sort())
  })

  it('đủ tối thiểu: ba cảnh dễ, hai cảnh vừa', () => {
    const count = (level: number) => SCENES.filter((scene) => scene.level === level).length
    expect(count(1)).toBeGreaterThanOrEqual(3)
    expect(count(2)).toBeGreaterThanOrEqual(2)
    for (const scene of SCENES) expect(SCENE_LEVELS.map((item) => item.level)).toContain(scene.level)
  })
})

describe.each(SCENES)('cảnh $id', (scene) => {
  const en = scene.lines.map((line) => line.en)
  const names = [scene.cast.f, scene.cast.m]

  it('đủ hai vai, tên khác nhau, đủ chữ', () => {
    expect(new Set(scene.lines.map((line) => line.who))).toEqual(new Set(['f', 'm']))
    expect(scene.cast.f).not.toBe(scene.cast.m)
    expect(scene.rev).toBeGreaterThanOrEqual(1)
    for (const text of [scene.title, scene.setting, ...scene.lines.map((line) => line.vi)]) expect(text.trim()).toBeTruthy()
  })

  it('giới hạn từ và ký tự', () => {
    for (const sentence of en) {
      expect(sentence).toMatch(/^[A-Za-z .,!?'-]+$/)
      expect(sentence.length).toBeLessThanOrEqual(80)
      expect(wordsOf(sentence).length).toBeLessThanOrEqual(scene.level === 1 ? 9 : 12)
      expect(sentence).not.toMatch(/gonna|wanna/i)
      expect(looksVietnamese(sentence)).toBe(false)
    }
  })

  it('không có hai câu liền nhau trùng chữ, bối cảnh không trích lời thoại', () => {
    const plain = en.map((sentence) => sentence.toLowerCase().replace(/[^a-z' ]/g, ''))
    plain.forEach((sentence, i) => expect(sentence).not.toBe(plain[i + 1]))
    for (const sentence of en) expect(scene.setting).not.toContain(sentence)
  })

  it('từng câu và cả đoạn tự chấm 100%', () => {
    for (const result of gradeEach(en, en, names)) expect(result.percent).toBe(100)
    expect(grade(en, en.join(' '), names).percent).toBe(100)
  })

  it('bỏ sót một câu bất kỳ không làm lệch câu khác', () => {
    en.forEach((_, skipped) => {
      const texts = typedByLine(grade(en, en.filter((__, i) => i !== skipped).join(' '), names), en.length)
      const broken = gradeEach(en, texts, names).flatMap((result, i) => (isFull(result) ? [] : [i]))
      expect(broken).toEqual([skipped])
    })
  })
})

describe.each(SCENES)('chép dở cảnh $id', (scene) => {
  const en = scene.lines.map((line) => line.en)
  const names = [scene.cast.f, scene.cast.m]
  // Người học gõ không hoa, không dấu câu.
  const plain = (sentence: string) => sentence.toLowerCase().replace(/[^a-z' ]/g, '')

  /** Chép các câu `kept` thành một đoạn thì đúng các câu đó trọn, câu khác để trống. */
  const expectOnly = (kept: number[]) => {
    const texts = typedByLine(grade(en, kept.map((i) => plain(en[i]!)).join(' '), names), en.length)
    expect(texts.flatMap((text, i) => (text ? [i] : []))).toEqual(kept)
    expect(gradeEach(en, texts, names).flatMap((result, i) => (isFull(result) ? [i] : []))).toEqual(kept)
  }

  it('chỉ nghe ra một câu', () => {
    expect.hasAssertions()
    en.forEach((_, i) => expectOnly([i]))
  })

  it('bỏ sót hai câu liền nhau', () => {
    expect.hasAssertions()
    en.slice(1).forEach((_, i) => expectOnly(en.map((__, k) => k).filter((k) => k !== i && k !== i + 1)))
  })
})
