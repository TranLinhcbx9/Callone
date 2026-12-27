// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { describe, expect, it } from 'vitest'
import { extractMapsUrl, isDirectionsLink, isValidMapsUrl } from '@/modules/places/domain/mapsUrl'

const SHORT = 'https://maps.app.goo.gl/AbCdEf123456'
const char = (code: number) => String.fromCodePoint(code)

describe('isValidMapsUrl: link mở địa điểm của Google Maps', () => {
  it.each<string>([
    SHORT,
    'https://maps.app.goo.gl/a_B-9',
    // bản iOS thêm tham số sau mã
    `${SHORT}?g_st=ic`,
    'https://goo.gl/maps/abc123XYZ',
    'https://goo.gl/maps/abc123?g_st=ic',
    'https://maps.google.com/?q=16.4637,107.5909',
    'https://maps.google.com?q=Hue',
    'https://maps.google.com/',
    'https://maps.google.com/maps',
    'https://maps.google.com/maps?cid=1234567890',
    'https://maps.google.com.vn/maps/place/abc',
    'https://www.google.com/maps',
    'https://www.google.com/maps/',
    'https://www.google.com/maps/place/B%C3%BAn+b%C3%B2/@16.46,107.59,17z/data=!3m1!4b1!4m6',
    'https://www.google.com/maps/place/Bún+bò+Huế/@16.46,107.59,17z',
    'https://google.com/maps?q=1,2',
    'https://www.google.com.vn/maps/search/?api=1&query=Qu%C3%A1n',
    'https://google.com.vn/maps/@16.4,107.5,15z',
    'https://www.google.com/maps/search/?api=1&query=../..',
  ])('nhận %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(true)
  })
})

describe('isValidMapsUrl: từ chối', () => {
  it.each<[string, string]>([
    ['chuỗi rỗng', ''],
    ['http', 'http://maps.app.goo.gl/abc'],
    ['scheme viết hoa', 'HTTPS://maps.app.goo.gl/abc'],
    ['thiếu scheme', 'maps.app.goo.gl/abc'],
    ['bỏ scheme', '//www.google.com/maps'],
    ['một gạch chéo', 'https:/www.google.com/maps'],
    ['thừa gạch chéo', 'https:///www.google.com/maps'],
    ['javascript', 'javascript:alert(1)//https://maps.app.goo.gl/abc'],
    ['chữ thừa phía trước', `x${SHORT}`],
  ])('%s: %j', (_name, url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<string>([
    'https://www.google.com@evil.com/maps',
    'https://user@www.google.com/maps',
    'https://user:pass@www.google.com/maps',
    'https://evil.com@www.google.com/maps',
    'https://@www.google.com/maps',
  ])('userinfo: %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<string>([
    'https://www.google.com:443/maps',
    'https://www.google.com:8443/maps',
    'https://maps.app.goo.gl:443/abc',
    'https://www.google.com:/maps',
  ])('cổng: %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<string>([
    'https://Maps.app.goo.gl/abc',
    'https://WWW.GOOGLE.COM/maps',
    'https://www.google.com./maps',
    'https://www.google.com.evil.com/maps',
    'https://maps.google.com.evil.com/maps',
    'https://maps.app.goo.gl.evil.com/abc',
    'https://evilgoogle.com/maps',
    'https://wwwgoogle.com/maps',
    'https://google.co/maps',
    'https://www.google.de/maps',
    'https://www.maps.google.com/maps',
    'https://app.goo.gl/abc',
    'https://www.googIe.com/maps',
    // chữ o Kirin trông giống chữ o Latinh
    `https://www.g${char(0x043e)}${char(0x043e)}gle.com/maps`,
    // chữ toàn chiều rộng mà new URL() tự đổi về ASCII
    `https://${char(0xff47)}oogle.com/maps`,
    `https://www${char(0x3002)}google.com/maps`,
    'https://www%2Egoogle%2Ecom/maps',
    'https://www.google.com%2F@evil.com/maps',
    'https://evil.com/https://www.google.com/maps',
    'https://evil.com?https://maps.app.goo.gl/abc',
  ])('host giả hoặc viết khác: %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<string>([
    'https://maps.app.goo.gl',
    'https://maps.app.goo.gl/',
    'https://maps.app.goo.gl?link=https://evil.com',
    'https://maps.app.goo.gl/abc/',
    'https://maps.app.goo.gl/a/b',
    'https://maps.app.goo.gl/abc.def',
    'https://maps.app.goo.gl/abc%20',
    'https://goo.gl/abc123',
    'https://goo.gl/maps',
    'https://goo.gl/maps/',
    'https://goo.gl/maps/a/b',
    'https://goo.gl?q=1',
    'https://maps.google.com',
    'https://maps.google.com/url?q=https://evil.com',
    'https://maps.google.com/mapsx',
    'https://www.google.com',
    'https://www.google.com/',
    'https://www.google.com?q=1',
    'https://www.google.com/mapsx',
    'https://www.google.com/Maps',
    'https://www.google.com/url?q=https://evil.com',
    'https://www.google.com/search?q=maps',
    'https://google.com.vn/?/maps',
  ])('đường dẫn không phải địa điểm: %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<string>([
    'https://www.google.com/maps/dir',
    'https://www.google.com/maps/dir/',
    'https://www.google.com/maps/dir/16.4,107.5/Qu%C3%A1n',
    'https://www.google.com/maps/dir/?api=1&destination=Hue',
    'https://www.google.com/maps/dir?saddr=1',
    'https://maps.google.com/maps/dir/a/b',
    'https://google.com.vn/maps/dir//Hue',
  ])('link chỉ đường: %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<string>([
    'https://www.google.com/maps/..',
    'https://www.google.com/maps/.',
    'https://www.google.com/maps/../url?q=https://evil.com',
    'https://www.google.com/maps/%2e%2e/url',
    'https://www.google.com/maps/%2E%2E/url',
    'https://www.google.com/maps/.%2e/url',
    'https://www.google.com/maps/%2E./url',
    'https://www.google.com/maps/./place',
    'https://www.google.com/maps/%2e/place',
    'https://www.google.com/maps/place/..?q=1',
    'https://maps.google.com/../maps',
    'https://maps.google.com/maps/place/../../url',
  ])('đoạn "." hay "..": %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it.each<[string, number]>([
    ['dấu cách', 0x20],
    ['tab', 0x09],
    ['xuống dòng', 0x0a],
    ['CR', 0x0d],
    ['NUL', 0x00],
    ['ký tự điều khiển', 0x1f],
    ['DEL', 0x7f],
    ['điều khiển C1', 0x9f],
    ['NEL', 0x85],
    ['NBSP', 0xa0],
    ['khoảng trắng em', 0x2003],
    ['rộng bằng không', 0x200b],
    ['BOM', 0xfeff],
    ['khoảng trắng CJK', 0x3000],
  ])('%s ở bất kỳ đâu', (_name, code) => {
    expect(isValidMapsUrl(`https://www.google.com/maps/a${char(code)}b`)).toBe(false)
    expect(isValidMapsUrl(`${char(code)}${SHORT}`)).toBe(false)
    expect(isValidMapsUrl(`${SHORT}${char(code)}`)).toBe(false)
  })

  it.each<string>([
    'https://www.google.com\\@evil.com/maps',
    'https://www.google.com/maps\\..\\url',
    'https://www.google.com\\maps',
    'https://www.google.com/maps?q=a\\b',
    'https://www.google.com/maps#',
    'https://www.google.com/maps/place/x#frag',
    `${SHORT}#`,
  ])('dấu gạch ngược hoặc #: %j', (url) => {
    expect(isValidMapsUrl(url)).toBe(false)
  })

  it('tối đa 1000 ký tự, đếm theo ký tự', () => {
    const base = 'https://www.google.com/maps?q='
    expect(isValidMapsUrl(base + 'a'.repeat(1000 - base.length))).toBe(true)
    expect(isValidMapsUrl(base + 'a'.repeat(1001 - base.length))).toBe(false)
    expect(isValidMapsUrl(base + '🍜'.repeat(1000 - base.length))).toBe(true)
  })
})

describe('isDirectionsLink: link chỉ đường mà luật theo đường dẫn để lọt', () => {
  const LEGACY = 'https://maps.google.com/?saddr=1+Nha+Toi&daddr=Quan'

  it.each<string>([
    LEGACY,
    'https://www.google.com/maps?saddr=Nha&daddr=Quan',
    'https://www.google.com/maps?f=d&SADDR=Nha',
    'https://maps.google.com.vn/maps?daddr=Quan',
    'https://maps.google.com?s%61ddr=Nha',
    'https://goo.gl/maps/abc?saddr=Nha',
    'https://www.google.com/maps//dir/Nha/Quan',
    'https://maps.google.com/maps/%2Fdir/Nha/Quan',
    'https://www.google.com/maps/%64ir/Nha/Quan',
    'https://www.google.com/maps/D%49%52/Nha',
  ])('%j qua được luật mục 6 nhưng không nhận khi dán', (url) => {
    // Đối chứng: đúng là luật chung với SQL để lọt, nên phải chặn riêng ở phía client.
    expect(isValidMapsUrl(url)).toBe(true)
    expect(isDirectionsLink(url)).toBe(true)
    expect(extractMapsUrl(url)).toBeNull()
  })

  it.each<string>([
    SHORT,
    `${SHORT}?g_st=ic`,
    'https://maps.google.com/?q=16.4637,107.5909',
    'https://www.google.com/maps?q=saddr=1',
    'https://www.google.com/maps/search/?api=1&query=daddr',
    'https://www.google.com/maps/place/Saddr+Dir/@16,107,15z',
  ])('%j là link địa điểm', (url) => {
    expect(isDirectionsLink(url)).toBe(false)
    expect(extractMapsUrl(url)).toBe(url)
  })

  it('bỏ qua link chỉ đường, lấy link địa điểm đứng sau nó', () => {
    expect(extractMapsUrl(`${LEGACY} rồi ${SHORT}`)).toBe(SHORT)
  })
})

describe('extractMapsUrl', () => {
  it('lấy link ngắn từ đoạn chia sẻ của Android có cả tên và địa chỉ', () => {
    const shared = `Bún bò Huế cô Ba\n1 Lê Lợi, Phú Hội, Huế, Việt Nam\n${SHORT}`
    expect(extractMapsUrl(shared)).toBe(SHORT)
  })

  it.each<[string, string]>([
    [SHORT, SHORT],
    [`  ${SHORT}\n`, SHORT],
    [`${SHORT}?g_st=ic`, `${SHORT}?g_st=ic`],
    [`Quán này nè ${SHORT} ngon lắm`, SHORT],
    [`Địa chỉ:${SHORT}`, SHORT],
    [`Ăn thử ${SHORT}.`, SHORT],
    [`Ăn thử ${SHORT}...`, SHORT],
    [`Đi không ${SHORT}?!`, SHORT],
    [`(${SHORT}),`, SHORT],
    [`"${SHORT}"`, SHORT],
    [`<${SHORT}>`, SHORT],
    [`“${SHORT}”…`, SHORT],
    [`${char(0x200b)}${SHORT}${char(0x200b)}`, SHORT],
    [`Quán A${char(0xa0)}${SHORT}`, SHORT],
    ['Xem https://www.google.com/maps/place/Qu%C3%A1n+(CN2) nhé', 'https://www.google.com/maps/place/Qu%C3%A1n+(CN2)'],
    ['(https://www.google.com/maps/place/Qu%C3%A1n+(CN2))', 'https://www.google.com/maps/place/Qu%C3%A1n+(CN2)'],
    ['Xem https://www.google.com/maps/place/x/ .', 'https://www.google.com/maps/place/x/'],
    [`Facebook https://facebook.com/quan và bản đồ ${SHORT}`, SHORT],
    ['https://www.google.com/maps/dir/a/b rồi https://goo.gl/maps/xyz', 'https://goo.gl/maps/xyz'],
  ])('%j cho %s', (text, expected) => {
    expect(extractMapsUrl(text)).toBe(expected)
  })

  it('cả đoạn dán đúng là một link hợp lệ thì giữ nguyên từng ký tự', () => {
    for (const url of ['https://www.google.com/maps?q=Qu%C3%A1n!', 'https://maps.google.com/?q=Hue.']) {
      expect(extractMapsUrl(url)).toBe(url)
    }
  })

  it.each<string>([
    '',
    '   ',
    'Bún bò Huế cô Ba, 1 Lê Lợi',
    'https://facebook.com/quan-ngon',
    'http://maps.app.goo.gl/abc',
    'maps.app.goo.gl/abc',
    'https://www.google.com/maps/dir/16.4,107.5/Hue',
    'https://www.google.com/maps/..',
    'https://www.google.com/maps/.',
    'https://evil.com/?u=https://maps.app.goo.gl/abc',
    'http://evil.com/https://maps.app.goo.gl/abc',
    `${SHORT}#frag`,
  ])('%j không có link dùng được', (text) => {
    expect(extractMapsUrl(text)).toBeNull()
  })

  it('link lấy ra luôn qua được isValidMapsUrl', () => {
    const texts = [`a ${SHORT}.`, `b https://www.google.com/maps/place/x)`, `c https://goo.gl/maps/abc;`]
    for (const text of texts) {
      const url = extractMapsUrl(text)
      expect(url !== null && isValidMapsUrl(url), text).toBe(true)
    }
  })
})
