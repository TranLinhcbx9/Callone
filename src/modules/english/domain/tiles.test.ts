import { describe, expect, it } from 'vitest'
import { seededRandom } from '@/modules/english/domain/random'
import { endMark, HOMOPHONES, isBuilt, normalizeSentence, tilesOf, wordsOf, type Tile } from '@/modules/english/domain/tiles'

const tiles = (...texts: string[]): Tile[] => texts.map((text, index) => ({ key: String(index), text }))
const texts = (list: readonly Tile[]) => list.map((tile) => tile.text)
const seeds = Array.from({ length: 200 }, (_, seed) => seed)

describe('wordsOf', () => {
  it('bỏ dấu câu, giữ nháy đơn và đổi nháy cong thành thẳng', () => {
    expect(wordsOf('No, that’s it, thanks.')).toEqual(['no', "that's", 'it', 'thanks'])
    expect(wordsOf('He said: "go" … now; ok?')).toEqual(['he', 'said', 'go', 'now', 'ok'])
  })

  it('viết thường chữ đầu mỗi câu, giữ I, I\'m, tên riêng và chữ hoa giữa câu', () => {
    expect(wordsOf("Sure. What size? I'm Lan. Monday works.")).toEqual(['sure', 'what', 'size', "I'm", 'Lan', 'Monday', 'works'])
    expect(wordsOf('Yes, I speak English.')).toEqual(['yes', 'I', 'speak', 'English'])
    expect(wordsOf('Tom and I. TV is on.')).toEqual(['Tom', 'and', 'I', 'TV', 'is', 'on'])
    expect(wordsOf('May I sit here?')).toEqual(['may', 'I', 'sit', 'here'])
  })

  it('dấu chấm của chữ viết tắt không cắt câu', () => {
    expect(wordsOf('May I speak to Mr. Brown?')).toEqual(['may', 'I', 'speak', 'to', 'Mr', 'Brown'])
    expect(wordsOf('Dr. Lee is here.')).toEqual(['Dr', 'Lee', 'is', 'here'])
    expect(wordsOf('See you at three p.m.')).toEqual(['see', 'you', 'at', 'three', 'pm'])
    expect(wordsOf('I start at nine a.m. on Monday.')).toEqual(['I', 'start', 'at', 'nine', 'am', 'on', 'Monday'])
    expect(wordsOf('It opens at nine a.m. See you there.')).toEqual(['it', 'opens', 'at', 'nine', 'am', 'see', 'you', 'there'])
    // Chỉ là đuôi của chữ khác thì vẫn là hết câu.
    expect(wordsOf('Me first. Then you.')).toEqual(['me', 'first', 'then', 'you'])
  })
})

describe('tilesOf', () => {
  it('đủ mảnh, key không trùng dù chữ lặp', () => {
    const result = tilesOf('The more the better.', ['gone'], seededRandom(1))
    expect(texts(result).sort()).toEqual(['better', 'gone', 'more', 'the', 'the'])
    expect(new Set(result.map((tile) => tile.key)).size).toBe(5)
  })

  it('không bao giờ trả đúng thứ tự câu', () => {
    for (const seed of seeds) {
      expect(texts(tilesOf('To go, please.', [], seededRandom(seed)))).not.toEqual(['to', 'go', 'please'])
      expect(texts(tilesOf('Thank you.', [], seededRandom(seed)))).toEqual(['you', 'thank'])
      const withExtra = texts(tilesOf('Thank you.', ['very'], seededRandom(seed)))
      expect(withExtra.filter((text) => text !== 'very')).toEqual(['you', 'thank'])
    }
  })

  it('rng luôn trả một số thì vẫn ra thứ tự khác', () => {
    for (const value of [0, 0.5, 0.999999]) {
      expect(texts(tilesOf('Can I pay by card?', [], () => value))).not.toEqual(['can', 'I', 'pay', 'by', 'card'])
    }
  })

  it('một mảnh, hoặc mọi mảnh giống nhau, thì trả nguyên', () => {
    expect(texts(tilesOf('Sure.', [], seededRandom(1)))).toEqual(['sure'])
    const same = tilesOf('No, no, no.', [], () => 0)
    expect(same.map((tile) => tile.key)).toEqual(['t0', 't1', 't2'])
  })
})

describe('chấm câu ghép', () => {
  it('endMark', () => {
    expect(endMark('Can I pay by card?')).toBe('?')
    expect(endMark('Enjoy!')).toBe('!')
    expect(endMark('To go, please.')).toBe('.')
    expect(endMark('He asked "why?"')).toBe('?')
    expect(endMark('Sure')).toBe('.')
  })

  it('normalizeSentence', () => {
    expect(normalizeSentence('  No,  that’s IT, thanks. ')).toBe("no that's it thanks")
    expect(normalizeSentence('Dr. Lee, three p.m.')).toBe('dr lee three pm')
  })

  it('isBuilt so theo chữ, nhận orders, I\'ll khác Ill', () => {
    expect(isBuilt(tiles('the', 'more', 'the', 'better'), 'The more the better.')).toBe(true)
    expect(isBuilt(tiles('go', 'to', 'please'), 'To go, please.')).toBe(false)
    expect(isBuilt(tiles('please', 'to', 'go'), 'To go, please.', ['Please, to go.'])).toBe(true)
    expect(isBuilt(tiles('Ill', 'go'), "I'll go.")).toBe(false)
    expect(isBuilt(tiles("I'll", 'go'), 'I’ll go.')).toBe(true)
    expect(isBuilt(tiles('see', 'Mr', 'Brown', 'at', 'three', 'pm'), 'See Mr. Brown at three p.m.')).toBe(true)
  })

  it('HOMOPHONES viết thường', () => {
    for (const word of ['to', 'two', 'too', 'their', "they're", "you're", "it's"]) expect(HOMOPHONES.has(word)).toBe(true)
    for (const word of HOMOPHONES) expect(word).toBe(word.toLowerCase())
  })
})
