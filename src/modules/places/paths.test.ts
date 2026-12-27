import { describe, expect, it } from 'vitest'
import { PLACES_BASE_PATH, parseShareLink, placesPaths, shareLink } from '@/modules/places/paths'

const TOKEN = 'quan-an-demo-token-2026a'
const OTHER = 'Ab_-Cd0123456789EfGhIjKl'
const PLACE = '3f2b8c1e-9a4d-4e7b-8c2a-1d5e6f7a8b9c'
const LIST = '9c1d2e3f-4a5b-4c6d-8e7f-0a1b2c3d4e5f'

describe('placesPaths', () => {
  it('dựng đúng các đường dẫn của module', () => {
    expect(PLACES_BASE_PATH).toBe('/places')
    expect(placesPaths.home()).toBe('/places')
    expect(placesPaths.shared(TOKEN)).toBe(`/places/l/${TOKEN}`)
    expect(placesPaths.sharedPlace(TOKEN, PLACE)).toBe(`/places/l/${TOKEN}/p/${PLACE}`)
    expect(placesPaths.owner(LIST)).toBe(`/places/m/${LIST}`)
    expect(placesPaths.ownerNew(LIST)).toBe(`/places/m/${LIST}/new`)
    expect(placesPaths.ownerPlace(LIST, PLACE)).toBe(`/places/m/${LIST}/p/${PLACE}`)
    expect(placesPaths.ownerEdit(LIST, PLACE)).toBe(`/places/m/${LIST}/p/${PLACE}/edit`)
  })

  it('mã hóa ký tự đặc biệt để không phá đường dẫn', () => {
    expect(placesPaths.shared('a/b?c#d')).toBe('/places/l/a%2Fb%3Fc%23d')
    expect(placesPaths.ownerPlace(LIST, 'x y')).toBe(`/places/m/${LIST}/p/x%20y`)
  })

  it('shareLink ghép origin với đường dẫn chia sẻ, bỏ dấu / thừa', () => {
    expect(shareLink('https://callone.app', TOKEN)).toBe(`https://callone.app/places/l/${TOKEN}`)
    expect(shareLink('http://192.168.1.5:5173//', TOKEN)).toBe(`http://192.168.1.5:5173/places/l/${TOKEN}`)
    expect(shareLink('https://callone.app/', TOKEN, PLACE)).toBe(`https://callone.app/places/l/${TOKEN}/p/${PLACE}`)
  })
})

describe('parseShareLink', () => {
  it.each<[string, string]>([
    [TOKEN, TOKEN],
    [`  ${TOKEN} \n`, TOKEN],
    [OTHER, OTHER],
    [`https://callone.vercel.app/places/l/${TOKEN}`, TOKEN],
    [`http://localhost:5173/places/l/${TOKEN}/`, TOKEN],
    [`https://callone.app/places/l/${TOKEN}?utm=zalo#top`, TOKEN],
    [`callone.app/places/l/${TOKEN}`, TOKEN],
    [`/places/l/${TOKEN}`, TOKEN],
    [`places/l/${TOKEN}`, TOKEN],
    [`Quán ruột ở Huế nè: https://callone.app/places/l/${TOKEN} nhớ ghé nha`, TOKEN],
    [`(https://callone.app/places/l/${TOKEN}).`, TOKEN],
    [`https://callone.app/places/l/${OTHER} https://callone.app/places/l/${TOKEN}`, OTHER],
  ])('%j là link của cả danh sách', (input, token) => {
    expect(parseShareLink(input)).toEqual({ token, placeId: null })
  })

  it.each<string>([
    `https://callone.app/places/l/${TOKEN}/p/${PLACE}`,
    `/places/l/${TOKEN}/p/${PLACE}`,
    `Quán này ngon: https://callone.app/places/l/${TOKEN}/p/${PLACE}.`,
    `https://callone.app/places/l/${TOKEN}/p/${PLACE}?x=1`,
  ])('%j mở thẳng một quán', (input) => {
    expect(parseShareLink(input)).toEqual({ token: TOKEN, placeId: PLACE })
  })

  it('phần quán bị cắt cụt thì vẫn mở được danh sách', () => {
    for (const tail of ['/p/', '/p/abc', `/p/${PLACE.slice(1)}`, `/p/${PLACE}0`, '/x']) {
      expect(parseShareLink(`https://callone.app/places/l/${TOKEN}${tail}`)).toEqual({ token: TOKEN, placeId: null })
    }
  })

  it.each<string>([
    '',
    '   ',
    'abc',
    TOKEN.slice(1),
    `${TOKEN}x`,
    `https://callone.app/places/l/${TOKEN}x`,
    `https://callone.app/places/l/${TOKEN.slice(1)}`,
    'https://callone.app/places/l/',
    'https://callone.app/places',
    `https://callone.app/places/m/${LIST}`,
    `https://callone.app/bill-split/g/${TOKEN}`,
    `https://callone.app/xplaces/l/${TOKEN}`,
    `https://callone.app/l/${TOKEN}`,
  ])('%j không phải link chia sẻ', (input) => {
    expect(parseShareLink(input)).toBeNull()
  })

  it('không ném lỗi với đầu vào không phải chuỗi', () => {
    expect(parseShareLink(undefined as unknown as string)).toBeNull()
    expect(parseShareLink(null as unknown as string)).toBeNull()
  })

  it('đọc lại được link do chính module dựng ra', () => {
    expect(parseShareLink(shareLink('https://callone.app', OTHER))).toEqual({ token: OTHER, placeId: null })
    expect(parseShareLink(shareLink('https://callone.app', OTHER, PLACE))).toEqual({ token: OTHER, placeId: PLACE })
    expect(parseShareLink(placesPaths.sharedPlace(OTHER, PLACE))).toEqual({ token: OTHER, placeId: PLACE })
  })
})
