// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import {
  cityOptions,
  filterPlaces,
  similarPlaces,
  sortForOwner,
  sortForViewer,
  tagOptions,
  type ListFilter,
} from '@/modules/places/domain/list'
import { makePlace } from '@/modules/places/domain/testing/fixtures'
import type { Place } from '@/modules/places/domain/types'

const names = (places: readonly Place[]) => places.map((place) => place.name)

const NO_FILTER: ListFilter = { query: '', city: null, mealTime: null, tag: null, status: null }

const BUN = makePlace({
  name: 'Bún bò cô Ba',
  city: 'Huế',
  dish: 'bò gân',
  tags: ['bún phở'],
  mealTimes: ['morning'],
  note: 'đi sớm, trưa là hết',
  address: '1 Lê Lợi',
})
const CA_PHE = makePlace({
  name: 'Cà phê Vợt',
  city: 'TP.HCM',
  status: 'want',
  tags: ['Cà phê'],
  mealTimes: ['morning', 'afternoon'],
})
const NHAU = makePlace({ name: 'Ốc Nga', city: 'Đà Nẵng', mealTimes: ['evening', 'late'], tags: ['Nhậu'] })
const ALL = [BUN, CA_PHE, NHAU]

describe('filterPlaces', () => {
  const filter = (part: Partial<ListFilter>) => names(filterPlaces(ALL, { ...NO_FILTER, ...part }))

  it('không lọc gì thì giữ nguyên thứ tự, trả mảng mới', () => {
    const result = filterPlaces(ALL, NO_FILTER)
    expect(result).toEqual(ALL)
    expect(result).not.toBe(ALL)
  })

  it.each<[string, string[]]>([
    ['bun bo', ['Bún bò cô Ba']],
    ['BÚN', ['Bún bò cô Ba']],
    ['gan', ['Bún bò cô Ba']],
    ['pho', ['Bún bò cô Ba']],
    ['trua la het', ['Bún bò cô Ba']],
    ['le loi', ['Bún bò cô Ba']],
    ['oc nga', ['Ốc Nga']],
    ['ca phe', ['Cà phê Vợt']],
    // các từ nằm ở hai ô khác nhau vẫn tìm được
    ['bun loi', ['Bún bò cô Ba']],
    ['bun oc', []],
    ['   ', ['Bún bò cô Ba', 'Cà phê Vợt', 'Ốc Nga']],
  ])('tìm %j không cần dấu trong tên, món, nhãn, ghi chú, địa chỉ', (query, expected) => {
    expect(filter({ query })).toEqual(expected)
  })

  it('lọc theo thành phố, coi các cách gọi là một', () => {
    expect(filter({ city: 'Huế' })).toEqual(['Bún bò cô Ba'])
    expect(filter({ city: 'Sài Gòn' })).toEqual(['Cà phê Vợt'])
    expect(filterPlaces([makePlace({ city: 'da nang' })], { ...NO_FILTER, city: 'Đà Nẵng' })).toHaveLength(1)
  })

  it('lọc theo buổi, nhãn (không phân biệt hoa thường) và trạng thái', () => {
    expect(filter({ mealTime: 'morning' })).toEqual(['Bún bò cô Ba', 'Cà phê Vợt'])
    expect(filter({ mealTime: 'noon' })).toEqual([])
    expect(filter({ tag: 'cà phê' })).toEqual(['Cà phê Vợt'])
    // nhãn so theo cả dấu: "ca phe" là nhãn khác "cà phê"
    expect(filter({ tag: 'ca phe' })).toEqual([])
    expect(filter({ status: 'eaten' })).toEqual(['Bún bò cô Ba', 'Ốc Nga'])
    expect(filter({ status: 'want' })).toEqual(['Cà phê Vợt'])
  })

  it('các điều kiện cùng áp một lúc', () => {
    expect(filter({ mealTime: 'morning', status: 'eaten', query: 'bo' })).toEqual(['Bún bò cô Ba'])
    expect(filter({ mealTime: 'morning', city: 'Đà Nẵng' })).toEqual([])
  })
})

describe('sortForOwner', () => {
  it('mới thêm hay mới sửa nằm trên, không đổi mảng gốc', () => {
    const places = [
      makePlace({ name: 'cũ', updatedAt: '2026-01-02T08:00:00+00:00' }),
      makePlace({ name: 'mới nhất', updatedAt: '2026-12-27T10:00:00.123456+00:00' }),
      makePlace({ name: 'không rõ', updatedAt: null }),
      makePlace({ name: 'giữa', updatedAt: '2026-12-27T16:59:59+07:00' }),
    ]
    const before = names(places)
    expect(names(sortForOwner(places))).toEqual(['mới nhất', 'giữa', 'cũ', 'không rõ'])
    expect(names(places)).toEqual(before)
  })

  it('cùng thời điểm thì giữ thứ tự server gửi', () => {
    const places = [makePlace({ name: 'b' }), makePlace({ name: 'a' })]
    expect(names(sortForOwner(places))).toEqual(['b', 'a'])
  })
})

describe('sortForViewer', () => {
  it('điểm cao trước, rồi tháng ăn gần hơn, rồi theo tên; thiếu thì xuống cuối', () => {
    const places = [
      makePlace({ name: 'chưa chấm', rating: null, visitedMonth: '2026-12' }),
      makePlace({ name: '4 sao', rating: 4, visitedMonth: '2026-12' }),
      makePlace({ name: '5 sao không tháng', rating: 5, visitedMonth: null }),
      makePlace({ name: '5 sao cũ', rating: 5, visitedMonth: '2025-11' }),
      makePlace({ name: 'Ớt', rating: 5, visitedMonth: '2026-03' }),
      makePlace({ name: 'Ăn', rating: 5, visitedMonth: '2026-03' }),
      makePlace({ name: 'Bún', rating: 5, visitedMonth: '2026-03' }),
    ]
    const before = names(places)
    expect(names(sortForViewer(places))).toEqual([
      'Ăn',
      'Bún',
      'Ớt',
      '5 sao cũ',
      '5 sao không tháng',
      '4 sao',
      'chưa chấm',
    ])
    expect(names(places)).toEqual(before)
  })
})

describe('cityOptions và tagOptions', () => {
  it('thành phố không lặp, gộp cách viết, nhiều quán đứng trước', () => {
    const places = [
      makePlace({ city: 'Đà Lạt' }),
      makePlace({ city: 'Huế' }),
      makePlace({ city: 'da nang' }),
      makePlace({ city: 'Đà Nẵng' }),
      makePlace({ city: 'Bảo Lộc' }),
      makePlace({ city: 'bao loc' }),
      makePlace({ city: 'Bảo Lộc' }),
    ]
    expect(cityOptions(places)).toEqual(['Bảo Lộc', 'Đà Nẵng', 'Đà Lạt', 'Huế'])
    expect(cityOptions([])).toEqual([])
  })

  it('nhãn không lặp không phân biệt hoa thường, nhãn hay dùng đứng trước', () => {
    const places = [
      makePlace({ tags: ['Nhậu', 'bún phở'] }),
      makePlace({ tags: ['cà phê'] }),
      makePlace({ tags: ['bún phở', 'Cà Phê'] }),
      makePlace({ tags: ['Bún Phở'] }),
    ]
    expect(tagOptions(places)).toEqual(['bún phở', 'cà phê', 'Nhậu'])
    expect(tagOptions([])).toEqual([])
  })
})

describe('similarPlaces', () => {
  const places = [
    makePlace({ name: 'Quán bún bò cô Ba' }),
    makePlace({ name: 'Bún bò' }),
    makePlace({ name: 'Bún bò cô Ba' }),
    makePlace({ name: 'Bún chả' }),
    makePlace({ name: 'Ốc' }),
  ]

  it('gõ từ 3 ký tự mới gợi ý, không cần dấu', () => {
    expect(similarPlaces(places, '')).toEqual([])
    expect(similarPlaces(places, 'bu')).toEqual([])
    expect(similarPlaces(places, '  bu  ')).toEqual([])
    expect(names(similarPlaces(places, 'cha'))).toEqual(['Bún chả'])
  })

  it('trùng hẳn đứng đầu, rồi bắt đầu giống, rồi có chứa', () => {
    expect(names(similarPlaces(places, 'bun bo'))).toEqual(['Bún bò', 'Bún bò cô Ba', 'Quán bún bò cô Ba'])
  })

  it('tên đang gõ dài hơn tên đã lưu thì vẫn nhận ra', () => {
    expect(names(similarPlaces(places, 'Bún bò cô Ba Đông Ba'))).toEqual(['Bún bò', 'Bún bò cô Ba'])
    // chỉ khớp nguyên từ, và tên quá ngắn thì không kéo theo
    expect(names(similarPlaces(places, 'Bún bòn'))).toEqual([])
    expect(names(similarPlaces(places, 'Ốc Nga'))).toEqual([])
  })
})
