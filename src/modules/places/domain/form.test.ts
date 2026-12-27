// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import {
  MEAL_TIMES,
  PRICE_BANDS,
  draftFromPlace,
  emptyDraft,
  formatVisitedMonth,
  parseDraft,
  type PlaceDraft,
} from '@/modules/places/domain/form'
import { makePlace } from '@/modules/places/domain/testing/fixtures'
import type { PlaceInput } from '@/modules/places/domain/types'

/** Bản nháp tối thiểu gửi được. */
const draft = (overrides: Partial<PlaceDraft> = {}): PlaceDraft => ({
  ...emptyDraft('Huế', '2026-12'),
  name: 'Bún bò cô Ba',
  ...overrides,
})

function inputOf(value: PlaceDraft): PlaceInput {
  const result = parseDraft(value)
  if (!result.ok) throw new Error(`Bản nháp bị từ chối: ${JSON.stringify(result.errors)}`)
  return result.input
}

function errorsOf(value: PlaceDraft) {
  const result = parseDraft(value)
  return result.ok ? {} : result.errors
}

describe('PRICE_BANDS và MEAL_TIMES', () => {
  it('đúng nhãn và thứ tự', () => {
    expect(PRICE_BANDS).toEqual([
      { value: 'u30', label: 'Dưới 30k' },
      { value: '30_60', label: '30–60k' },
      { value: '60_120', label: '60–120k' },
      { value: '120_250', label: '120–250k' },
      { value: 'o250', label: 'Trên 250k' },
    ])
    expect(MEAL_TIMES).toEqual([
      { value: 'morning', label: 'Sáng' },
      { value: 'noon', label: 'Trưa' },
      { value: 'afternoon', label: 'Chiều' },
      { value: 'evening', label: 'Tối' },
      { value: 'late', label: 'Khuya' },
    ])
  })
})

describe('emptyDraft', () => {
  it('mặc định đã ăn, tháng này, điền sẵn thành phố', () => {
    expect(emptyDraft('Đà Lạt', '2026-12')).toEqual({
      name: '',
      city: 'Đà Lạt',
      status: 'eaten',
      rating: null,
      dish: '',
      priceBand: null,
      mealTimes: [],
      tags: [],
      address: '',
      mapsText: '',
      lat: null,
      lng: null,
      visitedMonth: '2026-12',
      note: '',
      hidden: false,
    })
  })

  it('mỗi lần là mảng mới', () => {
    expect(emptyDraft('', '2026-12').tags).not.toBe(emptyDraft('', '2026-12').tags)
  })
})

describe('draftFromPlace', () => {
  const full = makePlace({
    rating: 5,
    dish: 'bò gân',
    priceBand: '30_60',
    mealTimes: ['morning', 'noon'],
    tags: ['bún phở'],
    address: '1 Lê Lợi',
    mapsUrl: 'https://maps.app.goo.gl/abc',
    lat: 16.4637,
    lng: 107.5909,
    visitedMonth: '2026-03',
    note: 'đi sớm\ntrưa là hết',
    hidden: true,
  })

  it('nạp rồi lưu ngay thì gửi đúng dữ liệu cũ', () => {
    const { id: _id, mapCardOk: _card, version: _version, updatedAt: _updatedAt, ...input } = full
    expect(inputOf(draftFromPlace(full))).toEqual(input)
  })

  it('giá trị null thành ô trống, mảng được sao chép', () => {
    const value = draftFromPlace(makePlace())
    expect(value).toMatchObject({ dish: '', address: '', mapsText: '', visitedMonth: '', note: '', rating: null })
    expect(draftFromPlace(full).tags).not.toBe(full.tags)
    expect(draftFromPlace(full).mealTimes).not.toBe(full.mealTimes)
  })
})

describe('parseDraft', () => {
  it('chỉ cần tên và thành phố, ô trống thành null', () => {
    expect(inputOf(draft({ visitedMonth: '' }))).toEqual({
      name: 'Bún bò cô Ba',
      city: 'Huế',
      status: 'eaten',
      rating: null,
      dish: null,
      priceBand: null,
      mealTimes: [],
      tags: [],
      address: null,
      mapsUrl: null,
      lat: null,
      lng: null,
      visitedMonth: null,
      note: null,
      hidden: false,
    })
  })

  it('cắt khoảng trắng hai đầu, đưa về NFC, gộp tên thành phố', () => {
    const input = inputOf(
      draft({
        name: `  ${'Phở Thìn'.normalize('NFD')}${String.fromCodePoint(0x200b)}`,
        city: ' sai gon ',
        dish: '   ',
        note: '\n dòng một\n\ndòng hai \n',
      }),
    )
    expect(input.name).toBe('Phở Thìn'.normalize('NFC'))
    expect(input.city).toBe('TP.HCM')
    expect(input.dish).toBeNull()
    expect(input.note).toBe('dòng một\n\ndòng hai')
  })

  it('thiếu tên hoặc thành phố', () => {
    const blank = ` ${String.fromCodePoint(0xa0)}${String.fromCodePoint(0x2060)}`
    expect(errorsOf(draft({ name: blank, city: blank }))).toEqual({
      name: 'Nhập tên quán.',
      city: 'Chọn hoặc nhập thành phố.',
    })
  })

  it.each<[keyof PlaceDraft, number]>([
    ['name', 80],
    ['city', 60],
    ['dish', 200],
    ['address', 200],
    ['note', 1000],
  ])('ô %s tối đa %d ký tự, đếm theo ký tự', (field, max) => {
    expect(errorsOf(draft({ [field]: '🍜'.repeat(max) }))).toEqual({})
    expect(errorsOf(draft({ [field]: 'a'.repeat(max + 1) }))[field]).toContain(String(max))
  })

  it('nhãn: cắt khoảng trắng, bỏ rỗng và trùng không phân biệt hoa thường', () => {
    expect(inputOf(draft({ tags: [' Cà phê ', '', 'cà phê', 'CÀ PHÊ', 'nhậu'] })).tags).toEqual(['Cà phê', 'nhậu'])
  })

  it('nhãn: tối đa 10 nhãn, mỗi nhãn 30 ký tự', () => {
    const tags = Array.from({ length: 11 }, (_, index) => `nhãn ${index}`)
    expect(errorsOf(draft({ tags }))).toEqual({ tags: 'Tối đa 10 nhãn.' })
    expect(errorsOf(draft({ tags: tags.slice(1) }))).toEqual({})
    expect(errorsOf(draft({ tags: ['a'.repeat(30)] }))).toEqual({})
    expect(errorsOf(draft({ tags: ['a'.repeat(31)] }))).toEqual({ tags: 'Mỗi nhãn tối đa 30 ký tự.' })
  })

  it('buổi theo thứ tự trong ngày, không lặp', () => {
    expect(inputOf(draft({ mealTimes: ['late', 'morning', 'late'] })).mealTimes).toEqual(['morning', 'late'])
  })

  it('điểm là số nguyên 1 tới 5', () => {
    for (const rating of [1, 3, 5, null]) expect(inputOf(draft({ rating })).rating).toBe(rating)
    for (const rating of [0, 6, 4.5, Number.NaN]) {
      expect(errorsOf(draft({ rating })).rating, String(rating)).toBeDefined()
    }
  })

  it('lấy link Maps từ đoạn chia sẻ dán vào', () => {
    const mapsText = 'Bún bò cô Ba\n1 Lê Lợi, Huế\nhttps://maps.app.goo.gl/AbC?g_st=ic'
    expect(inputOf(draft({ mapsText })).mapsUrl).toBe('https://maps.app.goo.gl/AbC?g_st=ic')
  })

  it('dán thứ không phải link địa điểm thì báo, không lặng lẽ bỏ', () => {
    for (const mapsText of [
      'https://facebook.com/quan',
      'https://www.google.com/maps/dir/a/b',
      'https://maps.google.com/?saddr=Nha&daddr=Quan',
      'Bún bò cô Ba, 1 Lê Lợi',
    ]) {
      expect(errorsOf(draft({ mapsText })), mapsText).toEqual({
        mapsText: 'Chỉ nhận link mở địa điểm trên Google Maps, không nhận link chỉ đường.',
      })
    }
  })

  it('tọa độ có đủ cặp và trong phạm vi', () => {
    expect(inputOf(draft({ lat: -90, lng: 180 }))).toMatchObject({ lat: -90, lng: 180 })
    for (const [lat, lng] of [
      [16, null],
      [null, 107],
      [91, 0],
      [0, 181],
      [Number.NaN, 0],
    ] as const) {
      expect(errorsOf(draft({ lat, lng })).lat, `${lat},${lng}`).toBeDefined()
    }
  })

  it('tháng ăn dạng YYYY-MM, năm 2000 tới 2100', () => {
    for (const visitedMonth of ['2000-01', '2100-12', '2026-03']) {
      expect(inputOf(draft({ visitedMonth })).visitedMonth).toBe(visitedMonth)
    }
    for (const visitedMonth of ['1999-12', '2101-01', '2026-00', '2026-13', '2026-3', '03/2026', '2026-03-01', 'abc']) {
      expect(errorsOf(draft({ visitedMonth })).visitedMonth, visitedMonth).toBeDefined()
    }
  })

  it('quán muốn thử thì không có tháng ăn, kể cả khi còn sót chữ tự điền', () => {
    expect(inputOf(draft({ status: 'want' }))).toMatchObject({ status: 'want', visitedMonth: null })
    expect(errorsOf(draft({ status: 'want', visitedMonth: 'abc' }))).toEqual({})
  })

  it('báo mọi ô sai cùng lúc', () => {
    expect(Object.keys(errorsOf(draft({ name: '', rating: 9, mapsText: 'x' }))).sort()).toEqual([
      'mapsText',
      'name',
      'rating',
    ])
  })

  it('không sửa bản nháp', () => {
    const value = draft({ tags: ['b', 'B'], mealTimes: ['late', 'morning'], name: '  A  ' })
    const before = JSON.stringify(value)
    parseDraft(value)
    expect(JSON.stringify(value)).toBe(before)
  })
})

describe('formatVisitedMonth', () => {
  it('đổi YYYY-MM thành MM/YYYY', () => {
    expect(formatVisitedMonth('2026-03')).toBe('03/2026')
    expect(formatVisitedMonth('2000-12')).toBe('12/2000')
  })

  it('chuỗi lạ thì giữ nguyên', () => {
    expect(formatVisitedMonth('')).toBe('')
    expect(formatVisitedMonth('hôm qua')).toBe('hôm qua')
  })
})
