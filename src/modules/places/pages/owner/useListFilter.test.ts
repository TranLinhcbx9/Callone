import { describe, expect, it } from 'vitest'
import type { ListFilter } from '@/modules/places/domain/list'
import { makePlace } from '@/modules/places/domain/testing/fixtures'
import { filterShowing } from '@/modules/places/pages/owner/useListFilter'

const eaten: ListFilter = { query: '', city: null, mealTime: null, tag: null, status: 'eaten' }

describe('filterShowing', () => {
  it('sang tab của quán vừa thêm', () => {
    expect(filterShowing(eaten, makePlace({ status: 'want' }))).toEqual({ ...eaten, status: 'want' })
    expect(filterShowing({ ...eaten, status: 'want' }, makePlace())).toEqual(eaten)
  })

  it('giữ tìm và lọc khi quán vẫn khớp', () => {
    const current: ListFilter = { ...eaten, query: 'bun', city: 'Huế' }
    expect(filterShowing(current, makePlace({ name: 'Bún bò', city: 'Huế' }))).toEqual(current)
  })

  it('bỏ tìm và lọc đang giấu quán', () => {
    const place = makePlace({ name: 'Cơm hến', city: 'Huế', status: 'want' })
    expect(filterShowing({ ...eaten, query: 'bun' }, place)).toEqual({ ...eaten, status: 'want' })
    expect(filterShowing({ ...eaten, city: 'Đà Nẵng' }, place)).toEqual({ ...eaten, status: 'want' })
    expect(filterShowing({ ...eaten, mealTime: 'noon' }, place)).toEqual({ ...eaten, status: 'want' })
    expect(filterShowing({ ...eaten, tag: 'chè' }, place)).toEqual({ ...eaten, status: 'want' })
  })
})
