// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import { cardScale, directionsUrl, embedUrl, placeQuery, viewOnMapsUrl } from '@/modules/places/domain/mapsLinks'
import { makePlace } from '@/modules/places/domain/testing/fixtures'

const SEARCH = 'https://www.google.com/maps/search/?api=1&query='
const DIRECTIONS = 'https://www.google.com/maps/dir/?api=1&destination='
const EMBED = 'https://www.google.com/maps/embed?origin=mfe&pb=!1m2!2m1!1s'

/** Tên có đủ thứ ký tự dễ phá URL. */
const NASTY = 'A&B "Cơm" #1? 100% \'ngon\'!!'

describe('placeQuery', () => {
  it('ghép tên, địa chỉ, thành phố', () => {
    expect(placeQuery(makePlace({ address: '1 Lê Lợi' }))).toBe('Bún bò cô Ba, 1 Lê Lợi, Huế')
  })

  it('bỏ phần không có', () => {
    expect(placeQuery(makePlace({ address: null }))).toBe('Bún bò cô Ba, Huế')
    expect(placeQuery(makePlace({ address: '   ' }))).toBe('Bún bò cô Ba, Huế')
  })
})

describe('viewOnMapsUrl', () => {
  it('mở đúng link đã dán', () => {
    const mapsUrl = 'https://maps.app.goo.gl/abc'
    expect(viewOnMapsUrl(makePlace({ mapsUrl }))).toBe(mapsUrl)
  })

  it('không có link thì tìm theo tên, địa chỉ, thành phố', () => {
    expect(viewOnMapsUrl(makePlace({ address: '1 Lê Lợi' }))).toBe(
      SEARCH + encodeURIComponent('Bún bò cô Ba, 1 Lê Lợi, Huế'),
    )
  })

  it('link không hợp lệ không bao giờ được đưa ra href', () => {
    for (const mapsUrl of ['javascript:alert(1)', 'https://evil.com/maps', 'https://www.google.com/maps/dir/a/b', '']) {
      expect(viewOnMapsUrl(makePlace({ mapsUrl })), mapsUrl).toBe(SEARCH + encodeURIComponent('Bún bò cô Ba, Huế'))
    }
  })

  it('link chỉ đường đã lỡ lưu cũng không mở: người xem không thấy điểm xuất phát của chủ', () => {
    const mapsUrl = 'https://maps.google.com/?saddr=1+Nha+Toi&daddr=Quan'
    expect(viewOnMapsUrl(makePlace({ mapsUrl }))).toBe(SEARCH + encodeURIComponent('Bún bò cô Ba, Huế'))
  })

  it('mã hóa ký tự đặc biệt trong tên', () => {
    const url = new URL(viewOnMapsUrl(makePlace({ name: NASTY })))
    expect(url.searchParams.get('query')).toBe(`${NASTY}, Huế`)
    expect(url.searchParams.get('api')).toBe('1')
    expect(url.hash).toBe('')
  })
})

describe('directionsUrl', () => {
  it('có tọa độ thì đi tới tọa độ', () => {
    expect(directionsUrl(makePlace({ lat: 16.4637, lng: 107.5909, address: '1 Lê Lợi' }))).toBe(
      `${DIRECTIONS}16.4637%2C107.5909`,
    )
    expect(directionsUrl(makePlace({ lat: 0, lng: -1.5 }))).toBe(`${DIRECTIONS}0%2C-1.5`)
  })

  it('không có tọa độ thì đi tới tên, địa chỉ, thành phố', () => {
    expect(directionsUrl(makePlace({ address: '1 Lê Lợi' }))).toBe(
      DIRECTIONS + encodeURIComponent('Bún bò cô Ba, 1 Lê Lợi, Huế'),
    )
    expect(directionsUrl(makePlace({ lat: 16.4, lng: null }))).toBe(
      DIRECTIONS + encodeURIComponent('Bún bò cô Ba, Huế'),
    )
  })

  it('không bao giờ kèm điểm xuất phát', () => {
    expect(new URL(directionsUrl(makePlace({ name: NASTY }))).searchParams.has('origin')).toBe(false)
  })
})

describe('embedUrl', () => {
  it('không có địa chỉ thì không có thẻ', () => {
    expect(embedUrl(makePlace({ address: null }))).toBeNull()
    expect(embedUrl(makePlace({ address: '  ' }))).toBeNull()
  })

  it('đúng dạng địa chỉ khung của Google', () => {
    expect(embedUrl(makePlace({ address: '1 Lê Lợi' }))).toBe(
      EMBED + encodeURIComponent('Bún bò cô Ba, 1 Lê Lợi, Huế'),
    )
  })

  it('bỏ mọi dấu "!" vì đó là dấu ngăn trong pb', () => {
    const url = embedUrl(makePlace({ name: '!Ngon!!', address: '1!2 Lê Lợi' })) ?? ''
    expect(url.startsWith(EMBED)).toBe(true)
    expect(url.slice(EMBED.length)).not.toContain('!')
    expect(decodeURIComponent(url.slice(EMBED.length))).toBe('Ngon, 12 Lê Lợi, Huế')
  })

  it('mã hóa &, #, ?, dấu nháy để không thoát khỏi tham số pb', () => {
    const url = new URL(embedUrl(makePlace({ name: NASTY, address: '5 Trần Phú' })) ?? '')
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/embed')
    expect([...url.searchParams.keys()]).toEqual(['origin', 'pb'])
    expect(url.hash).toBe('')
    expect(url.searchParams.get('pb')).toBe(`!1m2!2m1!1s${NASTY.replaceAll('!', '')}, 5 Trần Phú, Huế`)
  })
})

describe('cardScale', () => {
  it('cột hẹp hơn 400px thì dựng khung 400×400 rồi thu nhỏ', () => {
    expect(cardScale(320)).toEqual({ frameWidth: 400, frameHeight: 400, scale: 0.8, height: 320 })
    expect(cardScale(400)).toEqual({ frameWidth: 400, frameHeight: 400, scale: 1, height: 400 })
  })

  it('cột rộng hơn 400px thì để rộng thật', () => {
    expect(cardScale(640)).toEqual({ frameWidth: 640, frameHeight: 400, scale: 1, height: 400 })
  })

  it('chưa đo được cột thì không chiếm chỗ, không ra số âm hay NaN', () => {
    for (const width of [0, -10, Number.NaN]) {
      expect(cardScale(width)).toEqual({ frameWidth: 400, frameHeight: 400, scale: 0, height: 0 })
    }
  })
})
