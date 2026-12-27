import { describe, expect, it } from 'vitest'
import { draftFromPlace, emptyDraft, type PlaceDraft } from '@/modules/places/domain/form'
import { makePlace } from '@/modules/places/domain/testing/fixtures'
import {
  isSameInput,
  mergeDraft,
  openDeletedForm,
  openEditForm,
  openNewForm,
  parseForList,
  resolveConflict,
  resolveDeleted,
  type FormState,
} from '@/modules/places/pages/form/formState'
import type { PlaceDraftEntry } from '@/modules/places/storage'

const SAVED_ID = '11111111-1111-4111-8111-111111111111'
const FRESH_ID = '22222222-2222-4222-8222-222222222222'
const newId = () => FRESH_ID
const empty = emptyDraft('Huế', '2026-12')
const saved = makePlace({ id: SAVED_ID, name: 'Bún bò cô Ba', dish: 'bò gân', version: 1 })

const typed = (overrides: Partial<PlaceDraft> = {}): PlaceDraft => ({ ...empty, name: 'Bún bò cô Ba', ...overrides })
const entry = (draft: PlaceDraft, baseVersion: number | null = null): PlaceDraftEntry => ({
  draft,
  placeId: SAVED_ID,
  baseVersion,
})
const openNew = (stored: PlaceDraftEntry | null, places = [saved]) =>
  openNewForm({ stored, places, city: 'Huế', month: '2026-12', newId })

describe('openNewForm', () => {
  it('chưa có nháp: form trống với thành phố lần trước, tháng này và id mới', () => {
    expect(openNew(null)).toEqual({
      entry: { draft: empty, placeId: FRESH_ID, baseVersion: null },
      baseline: empty,
      notice: null,
    })
  })

  it('nháp chưa lên server: đưa lại nguyên, giữ id để gửi lại không trùng', () => {
    const stored = entry(typed({ note: 'đi sớm' }))
    expect(openNew(stored, [])).toEqual({ entry: stored, baseline: empty, notice: { kind: 'restored' } })
  })

  it('lần trước đã lưu đúng nội dung này (mất phản hồi): bỏ nháp', () => {
    const result = openNew(entry(typed({ dish: 'bò gân', city: 'hue', visitedMonth: '' })))
    expect(result.entry).toEqual({ draft: empty, placeId: FRESH_ID, baseVersion: null })
    expect(result.notice).toBeNull()
    expect(result.handOff).toBeUndefined()
  })

  it('đã lưu rồi gõ thêm: chuyển phần gõ thêm sang form sửa, không mất chữ', () => {
    const stored = entry(typed({ note: 'đi sớm' }))
    const result = openNew(stored)
    expect(result.handOff).toEqual({ ...stored, baseVersion: 1 })
    expect(result.entry).toEqual({ draft: empty, placeId: FRESH_ID, baseVersion: null })
    expect(result.notice).toEqual({ kind: 'moved', name: 'Bún bò cô Ba', placeId: SAVED_ID })
  })

  it('nháp cũ nay là quán khác: cấp id mới để không đè quán đã lưu', () => {
    const draft = typed({ name: 'Cơm hến bà Cam' })
    const result = openNew(entry(draft))
    expect(result.entry).toEqual({ draft, placeId: FRESH_ID, baseVersion: null })
    expect(result.handOff).toBeUndefined()
  })

  it('quán đã nhận ra là lưu rồi nhưng nay bị xóa: thành quán mới', () => {
    const result = openNew(entry(typed(), 1), [])
    expect(result.entry).toMatchObject({ placeId: FRESH_ID, baseVersion: null })
    expect(result.notice).toEqual({ kind: 'deleted' })
  })
})

describe('openEditForm', () => {
  const place = makePlace({ id: SAVED_ID, note: 'đi sớm', version: 3 })
  const clean = {
    entry: { draft: draftFromPlace(place), placeId: SAVED_ID, baseVersion: 3 },
    baseline: draftFromPlace(place),
    notice: null,
  }

  it('không có nháp, hoặc nháp giống hệt bản đã lưu', () => {
    expect(openEditForm(null, place)).toEqual(clean)
    expect(openEditForm(entry(draftFromPlace(place), 2), place)).toEqual(clean)
  })

  it('nháp của id khác (quán đã xóa từng được thêm lại) thì bỏ qua', () => {
    expect(openEditForm({ draft: typed(), placeId: FRESH_ID, baseVersion: null }, place)).toEqual(clean)
  })

  it('nháp cùng phiên bản: đưa lại chữ sửa dở', () => {
    const stored = entry({ ...draftFromPlace(place), note: 'trưa là hết' }, 3)
    expect(openEditForm(stored, place)).toEqual({
      entry: stored,
      baseline: draftFromPlace(place),
      notice: { kind: 'restored' },
    })
  })

  it('nháp của phiên bản cũ: giữ chữ và phiên bản cũ để server chặn đè im lặng', () => {
    const stored = entry({ ...draftFromPlace(place), note: 'trưa là hết' }, 2)
    expect(openEditForm(stored, place)).toEqual({ entry: stored, baseline: null, notice: { kind: 'stale' } })
  })
})

describe('resolveConflict', () => {
  const creating: FormState = { entry: entry(typed({ name: 'bun bo co ba', note: 'đi sớm' })), baseline: empty, notice: null }

  it('đang thêm, cùng tên: lần trước đã lưu, lần sau là sửa đúng phiên bản đó', () => {
    const result = resolveConflict(creating, saved, newId)
    expect(result.entry).toEqual({ ...creating.entry, baseVersion: 1 })
    expect(result.notice).toEqual({ kind: 'alreadySaved' })
  })

  it('đang thêm, tên khác: thành quán mới, không đè quán đã lưu', () => {
    const other: FormState = { ...creating, entry: entry(typed({ name: 'Cơm hến bà Cam' })) }
    const result = resolveConflict(other, saved, newId)
    expect(result.entry).toEqual({ ...other.entry, placeId: FRESH_ID })
    expect(result.notice).toEqual({ kind: 'splitOff', name: 'Bún bò cô Ba' })
  })

  it('đang sửa: giữ ô mình đổi, lấy ô máy khác đổi, không mở lại quán vừa ẩn', () => {
    const before = makePlace({ id: SAVED_ID, note: 'đi sớm', version: 1 })
    const after = makePlace({ id: SAVED_ID, note: 'đi sớm', dish: 'giò heo', hidden: true, version: 2 })
    const state: FormState = {
      entry: entry({ ...draftFromPlace(before), rating: 4 }, 1),
      baseline: draftFromPlace(before),
      notice: null,
    }
    const result = resolveConflict(state, after, newId)
    expect(result.entry.draft).toMatchObject({ rating: 4, dish: 'giò heo', hidden: true, note: 'đi sớm' })
    expect(result.entry.baseVersion).toBe(2)
    expect(result.baseline).toEqual(draftFromPlace(after))
    expect(result.notice).toEqual({ kind: 'merged' })
  })

  it('không còn biết mình sửa ô nào: giữ nguyên chữ và báo rõ', () => {
    const draft = typed({ note: 'trưa là hết' })
    const after = makePlace({ id: SAVED_ID, version: 4 })
    const result = resolveConflict({ entry: entry(draft, 2), baseline: null, notice: null }, after, newId)
    expect(result.entry).toEqual({ draft, placeId: SAVED_ID, baseVersion: 4 })
    expect(result.notice).toEqual({ kind: 'conflict' })
  })
})

describe('resolveDeleted', () => {
  it('giữ chữ, đổi sang id mới để lần lưu sau là tạo mới', () => {
    const draft = typed({ note: 'đi sớm' })
    expect(resolveDeleted({ entry: entry(draft, 2), baseline: null, notice: null }, newId)).toEqual({
      entry: { draft, placeId: FRESH_ID, baseVersion: null },
      baseline: null,
      notice: { kind: 'deleted' },
    })
  })
})

describe('openDeletedForm: quán đang sửa không còn trên server mà máy còn chữ đang sửa', () => {
  it('chữ sửa dở thành một quán mới, có id mới', () => {
    const draft = typed({ note: 'gõ dở' })
    expect(openDeletedForm(entry(draft, 3), newId)).toEqual({
      entry: { draft, placeId: FRESH_ID, baseVersion: null },
      baseline: null,
      notice: { kind: 'deleted' },
    })
  })

  it('đã thành quán mới ở lần trước thì giữ đúng id đó, để bấm Lưu lại không tạo trùng', () => {
    const stored = entry(typed(), null)
    expect(openDeletedForm(stored, () => 'id-khac').entry).toBe(stored)
  })

  it('quán thêm lại đã lên server (mất phản hồi): sửa đúng quán đó, không tạo quán thứ hai', () => {
    const added = makePlace({ id: SAVED_ID, note: 'đi sớm', version: 1 })
    const stored = entry({ ...draftFromPlace(added), note: 'trưa là hết' }, null)
    expect(openDeletedForm(stored, newId, [added])).toEqual({
      entry: { ...stored, baseVersion: 1 },
      baseline: draftFromPlace(added),
      notice: { kind: 'restored' },
    })
    // Đúng thứ đã lưu thì không còn gì phải giữ.
    expect(openDeletedForm(entry(draftFromPlace(added), null), newId, [added])).toEqual(openEditForm(null, added))
  })

  it('quán thêm lại đã được sửa tiếp ở nơi khác: báo bản cũ, không tạo quán thứ hai', () => {
    const added = makePlace({ id: SAVED_ID, version: 3 })
    const stored = entry({ ...draftFromPlace(added), note: 'trưa là hết' }, 1)
    expect(openDeletedForm(stored, newId, [added])).toEqual({ entry: stored, baseline: null, notice: { kind: 'stale' } })
  })

  it('lần thêm lại đã lên server mà chữ đang gõ là của quán khác: cấp id mới, không đè quán vừa thêm', () => {
    const added = makePlace({ id: SAVED_ID, name: 'Bún bò cô Ba', version: 1 })
    const draft = typed({ name: 'Cơm hến bà Cam' })
    expect(openDeletedForm(entry(draft, null), newId, [added])).toEqual({
      entry: { draft, placeId: FRESH_ID, baseVersion: null },
      baseline: null,
      notice: { kind: 'splitOff', name: 'Bún bò cô Ba' },
    })
  })

  it('chỉ khác dấu và hoa thường thì vẫn là quán đó', () => {
    const added = makePlace({ id: SAVED_ID, name: 'Bún bò cô Ba', version: 1 })
    const result = openDeletedForm(entry(typed({ name: 'bun bo co ba', note: 'đi sớm' }), null), newId, [added])
    expect(result.entry).toMatchObject({ placeId: SAVED_ID, baseVersion: 1 })
    expect(result.notice).toEqual({ kind: 'restored' })
  })

  it('đã biết lần trước lưu được rồi (đang sửa bản đó) thì đổi tên là đổi tên, không tách quán', () => {
    const added = makePlace({ id: SAVED_ID, name: 'Bún bò cô Ba', version: 1 })
    const stored = entry({ ...draftFromPlace(added), name: 'Bún bò cô Ba gốc Huế' }, 1)
    expect(openDeletedForm(stored, newId, [added])).toEqual({
      entry: stored,
      baseline: draftFromPlace(added),
      notice: { kind: 'restored' },
    })
  })
})

describe('mergeDraft', () => {
  it('tọa độ đi theo cặp', () => {
    const base = typed({ lat: 16, lng: 107 })
    const merged = mergeDraft(base, { ...base, lat: 17 }, { ...base, lat: 10, lng: 106 })
    expect([merged.lat, merged.lng]).toEqual([17, 107])
  })
})

describe('parseForList', () => {
  const places = [makePlace({ id: SAVED_ID, city: 'Phan Rang' })]

  it('dùng cách viết thành phố đã có trong danh sách', () => {
    const result = parseForList(typed({ city: 'phan rang' }), places, FRESH_ID)
    expect(result.ok && result.input.city).toBe('Phan Rang')
  })

  it('sửa chính quán duy nhất dùng thành phố đó thì giữ chữ mới gõ', () => {
    const result = parseForList(typed({ city: 'Phan rang' }), places, SAVED_ID)
    expect(result.ok && result.input.city).toBe('Phan rang')
  })
})

describe('isSameInput', () => {
  it('không phân biệt cách viết thành phố, phân biệt mọi ô khác', () => {
    expect(isSameInput(saved, { ...saved, city: 'hue' })).toBe(true)
    expect(isSameInput(saved, { ...saved, hidden: true })).toBe(false)
    expect(isSameInput(saved, { ...saved, tags: ['bún phở'] })).toBe(false)
  })
})
