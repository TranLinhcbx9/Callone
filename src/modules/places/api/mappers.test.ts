// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import type { OwnerSnapshotDto, ViewerSnapshotDto } from '@/modules/places/api/contract'
import {
  parseMyLists,
  parseProfile,
  parsePublicProfile,
  parsePublicProfiles,
  parseListSummaries,
  parsePlaceList,
  parseSnapshot,
  toPlaceData,
  toPlaceList,
} from '@/modules/places/api/mappers'
import type { PlaceInput } from '@/modules/places/domain/types'
import { AppError } from '@/shared/lib/errors'

const VIEW_TOKEN = 'viewtoken-demo-000000001'
const PLACE_ID = '11111111-1111-4111-8111-111111111111'

const viewerPlace = () => ({
  id: PLACE_ID,
  name: 'Bún bò cô Ba',
  city: 'Huế',
  rating: 5,
  dish: 'bò gân',
  price_band: '30_60' as const,
  meal_times: ['morning' as const, 'late' as const],
  tags: ['bún phở'],
  address: '1 Lê Lợi',
  maps_url: 'https://maps.app.goo.gl/abc123',
  lat: 16.4637,
  lng: 107.5909,
  visited_month: '2026-03',
  note: 'đi sớm',
  map_card_ok: true,
})

function ownerSnapshot(): OwnerSnapshotDto {
  return {
    v: 1,
    role: 'edit',
    list: {
      id: 'list-1',
      title: 'Quán ruột',
      view_token: VIEW_TOKEN,
      view_version: 2,
      updated_at: '2026-12-27T03:00:00+00:00',
    },
    places: [
      {
        ...viewerPlace(),
        version: 3,
        status: 'want',
        hidden: true,
        created_at: '2026-12-20T03:00:00+00:00',
        updated_at: '2026-12-26T03:00:00.123456+00:00',
      },
    ],
  }
}

const viewerSnapshot = (): ViewerSnapshotDto => ({
  v: 1,
  role: 'view',
  list: { id: 'list-1', title: 'Quán ruột' },
  places: [viewerPlace()],
})

/** Sao chép sâu rồi cho phép sửa tùy ý để dựng dữ liệu hỏng. */
function mutated(source: object, change: (copy: Record<string, any>) => void): unknown {
  const copy = JSON.parse(JSON.stringify(source)) as Record<string, any>
  change(copy)
  return copy
}

function thrownBy(run: () => unknown): AppError {
  try {
    run()
  } catch (error) {
    if (error instanceof AppError) return error
    throw error
  }
  throw new Error('Phải ném lỗi')
}

describe('parsePlaceList: người sửa', () => {
  it('đổi snake_case sang model, giữ phiên bản, trạng thái, cờ ẩn và token xem', () => {
    expect(parsePlaceList(ownerSnapshot())).toEqual({
      role: 'edit',
      id: 'list-1',
      title: 'Quán ruột',
      viewToken: VIEW_TOKEN,
      viewVersion: 2,
      places: [
        {
          id: PLACE_ID,
          name: 'Bún bò cô Ba',
          city: 'Huế',
          status: 'want',
          rating: 5,
          dish: 'bò gân',
          priceBand: '30_60',
          mealTimes: ['morning', 'late'],
          tags: ['bún phở'],
          address: '1 Lê Lợi',
          mapsUrl: 'https://maps.app.goo.gl/abc123',
          lat: 16.4637,
          lng: 107.5909,
          visitedMonth: '2026-03',
          note: 'đi sớm',
          hidden: true,
          mapCardOk: true,
          version: 3,
          updatedAt: '2026-12-26T03:00:00.123456+00:00',
        },
      ],
    })
  })

  it('mọi trường tùy chọn null và danh sách rỗng vẫn hợp lệ', () => {
    const empty = mutated(ownerSnapshot(), (s) => {
      Object.assign(s.places[0], {
        rating: null,
        dish: null,
        price_band: null,
        meal_times: [],
        tags: [],
        address: null,
        maps_url: null,
        lat: null,
        lng: null,
        visited_month: null,
        note: null,
      })
    })
    expect(parsePlaceList(empty).places[0]).toMatchObject({ rating: null, lat: null, mealTimes: [] })
    expect(parsePlaceList(mutated(ownerSnapshot(), (s) => (s.places = []))).places).toEqual([])
  })
})

describe('parsePlaceList: người xem', () => {
  it('nhận đúng hình dạng không có phiên bản, trạng thái, cờ ẩn, thời điểm, token xem', () => {
    const list = parsePlaceList(viewerSnapshot())
    expect(list).toMatchObject({ role: 'view', id: 'list-1', viewToken: null, viewVersion: null })
    expect(list.places[0]).toMatchObject({
      status: 'eaten',
      hidden: false,
      version: null,
      updatedAt: null,
      mapCardOk: true,
      name: 'Bún bò cô Ba',
    })
  })

  it('khóa thừa không lọt vào model, kể cả khi trông như dữ liệu của người sửa', () => {
    const leaky = mutated(viewerSnapshot(), (s) => {
      s.list.view_token = VIEW_TOKEN
      Object.assign(s.places[0], { status: 'want', hidden: true, version: 9, updated_at: 'x', secret: 'x' })
    })
    const list = parsePlaceList(leaky)
    expect(list.viewToken).toBeNull()
    expect(list.places[0]).toMatchObject({ status: 'eaten', hidden: false, version: null, updatedAt: null })
    expect(list.places[0]).not.toHaveProperty('secret')
  })
})

describe('parseSnapshot: từ chối dữ liệu sai', () => {
  const edit = (change: (copy: Record<string, any>) => void) => mutated(ownerSnapshot(), change)

  it('không phải object', () => {
    for (const raw of [null, undefined, 'x', 5, [], true]) {
      expect(thrownBy(() => parseSnapshot(raw)).kind, JSON.stringify(raw)).toBe('unknown')
    }
  })

  it('phiên bản snapshot khác 1 là app cũ, không phải dữ liệu hỏng', () => {
    const error = thrownBy(() => parseSnapshot(edit((s) => (s.v = 2))))
    expect(error).toMatchObject({ kind: 'outdated', code: 'OUTDATED' })
    expect(thrownBy(() => parseSnapshot(edit((s) => delete s.v))).kind).toBe('unknown')
    expect(thrownBy(() => toPlaceList({ ...ownerSnapshot(), v: 3 as never })).kind).toBe('outdated')
  })

  it.each<[string, (copy: Record<string, any>) => void]>([
    ['role lạ', (s) => (s.role = 'admin')],
    ['thiếu role', (s) => delete s.role],
    ['thiếu list', (s) => delete s.list],
    ['thiếu title', (s) => delete s.list.title],
    ['thiếu view_token', (s) => delete s.list.view_token],
    ['view_token sai dạng', (s) => (s.list.view_token = 'ngan')],
    ['view_version bằng 0', (s) => (s.list.view_version = 0)],
    ['view_version là chuỗi', (s) => (s.list.view_version = '2')],
    ['places không phải mảng', (s) => (s.places = {})],
    ['một quán không phải object', (s) => (s.places = [null])],
    ['thiếu id', (s) => delete s.places[0].id],
    ['name không phải chuỗi', (s) => (s.places[0].name = 5)],
    ['rating 6', (s) => (s.places[0].rating = 6)],
    ['rating lẻ', (s) => (s.places[0].rating = 4.5)],
    ['rating chuỗi', (s) => (s.places[0].rating = '5')],
    ['thiếu dish', (s) => delete s.places[0].dish],
    ['price_band lạ', (s) => (s.places[0].price_band = 'cheap')],
    ['buổi lạ', (s) => (s.places[0].meal_times = ['brunch'])],
    ['meal_times null', (s) => (s.places[0].meal_times = null)],
    ['nhãn không phải chuỗi', (s) => (s.places[0].tags = [1])],
    ['lat có mà lng không', (s) => (s.places[0].lng = null)],
    ['lng là chuỗi', (s) => (s.places[0].lng = '107')],
    ['thiếu map_card_ok', (s) => delete s.places[0].map_card_ok],
    ['thiếu version', (s) => delete s.places[0].version],
    ['status lạ', (s) => (s.places[0].status = 'gone')],
    ['thiếu hidden', (s) => delete s.places[0].hidden],
    ['thiếu updated_at', (s) => delete s.places[0].updated_at],
  ])('%s', (_name, change) => {
    const error = thrownBy(() => parseSnapshot(edit(change)))
    expect(error.kind).toBe('unknown')
    expect(error.message).toContain('sai định dạng')
  })

  it('người xem thiếu khóa được phép cũng bị từ chối', () => {
    const view = mutated(viewerSnapshot(), (s) => delete s.places[0].note)
    expect(thrownBy(() => parseSnapshot(view)).message).toContain('snapshot.places[0].note')
  })

  it('snapshot người xem gắn nhãn người sửa thì thiếu khóa nên bị từ chối', () => {
    expect(thrownBy(() => parseSnapshot(mutated(viewerSnapshot(), (s) => (s.role = 'edit')))).kind).toBe('unknown')
  })

  it('thông điệp lỗi không kèm token', () => {
    const error = thrownBy(() => parseSnapshot(edit((s) => (s.places[0].name = null))))
    expect(`${error.message} ${JSON.stringify(error.detail)}`).not.toContain(VIEW_TOKEN)
  })
})

describe('parseListSummaries', () => {
  const row = { token: VIEW_TOKEN, id: 'list-1', role: 'view', title: 'Huế', place_count: 0 }

  it('đổi place_count, giữ thứ tự server', () => {
    const second = { ...row, id: 'list-2', role: 'edit', place_count: 3 }
    expect(parseListSummaries([row, second])).toEqual([
      { token: VIEW_TOKEN, id: 'list-1', role: 'view', title: 'Huế', placeCount: 0 },
      { token: VIEW_TOKEN, id: 'list-2', role: 'edit', title: 'Huế', placeCount: 3 },
    ])
    expect(parseListSummaries([])).toEqual([])
  })

  it('từ chối hình dạng sai', () => {
    const wrong = [{ role: 'owner' }, { place_count: -1 }, { title: 1 }].map((change) => [{ ...row, ...change }])
    const bad: unknown[] = [null, {}, [null], ...wrong]
    for (const raw of bad) expect(thrownBy(() => parseListSummaries(raw)).kind, JSON.stringify(raw)).toBe('unknown')
  })
})

describe('toPlaceData', () => {
  const input: PlaceInput = {
    name: 'Cơm hến',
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
  }

  it('trường trống thì không gửi khóa; status, hidden và hai mảng luôn gửi', () => {
    expect(toPlaceData(input)).toEqual({
      name: 'Cơm hến',
      city: 'Huế',
      status: 'eaten',
      meal_times: [],
      tags: [],
      hidden: false,
    })
  })

  it('đủ trường thì đổi tên khóa sang snake_case, tọa độ 0 vẫn gửi', () => {
    const full: PlaceInput = {
      ...input,
      rating: 1,
      dish: 'hến xào',
      priceBand: 'u30',
      mealTimes: ['morning'],
      tags: ['bún phở'],
      address: '2 Hàn Mặc Tử',
      mapsUrl: 'https://maps.app.goo.gl/x',
      lat: 0,
      lng: 0,
      visitedMonth: '2026-12',
      note: 'ngon',
      hidden: true,
    }
    expect(toPlaceData(full)).toEqual({
      name: 'Cơm hến',
      city: 'Huế',
      status: 'eaten',
      rating: 1,
      dish: 'hến xào',
      price_band: 'u30',
      meal_times: ['morning'],
      tags: ['bún phở'],
      address: '2 Hàn Mặc Tử',
      maps_url: 'https://maps.app.goo.gl/x',
      lat: 0,
      lng: 0,
      visited_month: '2026-12',
      note: 'ngon',
      hidden: true,
    })
  })
})

describe('hàm tài khoản', () => {
  it('parsePublicProfile chỉ lấy khóa của người xem', () => {
    const place = {
      id: 'p1',
      name: 'Bún',
      city: 'Huế',
      rating: null,
      dish: null,
      price_band: null,
      meal_times: [],
      tags: [],
      address: null,
      maps_url: null,
      lat: null,
      lng: null,
      visited_month: null,
      note: null,
      map_card_ok: false,
    }
    const profile = parsePublicProfile({ v: 1, profile: { user_id: 'u', name: 'A', avatar_url: null }, places: [place] })
    expect(profile).toMatchObject({ userId: 'u', name: 'A', avatarUrl: null })
    expect(profile.places[0]).toMatchObject({ status: 'eaten', hidden: false, version: null })
  })

  it('sai hình dạng hoặc phiên bản mới thì báo lỗi', () => {
    expect(() => parseProfile({ v: 1, user_id: 'u', name: 'A', avatar_url: null, visibility: 'x' })).toThrow('visibility')
    expect(() => parseMyLists({ v: 2, lists: [] })).toThrow('phiên bản 2')
    expect(() => parsePublicProfiles({ v: 1, profiles: [{ user_id: 'u' }] })).toThrow('name')
  })
})
