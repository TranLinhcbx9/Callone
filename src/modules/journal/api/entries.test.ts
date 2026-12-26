import { describe, expect, it } from 'vitest'
import { listEntries, readDay, saveEntry, type KnownFiles, type SaveInput } from '@/modules/journal/api/entries'
import { createFakeGoogle } from '@/modules/journal/api/testing/fakeGoogle'
import type { PendingBlock } from '@/modules/journal/domain/entry'

const MORNING = new Date('2026-12-27T00:45:00Z') // 07:45 giờ Việt Nam
const LATER = new Date('2026-12-27T02:00:00Z') // 09:00
const NOON = new Date('2026-12-27T05:10:00Z') // 12:10

type Google = ReturnType<typeof createFakeGoogle>

const save = (google: Google, input: Partial<SaveInput> & { text: string }, sent: PendingBlock[] = []) =>
  saveEntry(google, { date: '2026-12-27', attempt: null, now: MORNING, ...input }, (block) => sent.push(block))

const documentsOf = (google: Google) => google.files.filter((file) => file.mimeType === 'document')
const content = (google: Google) => structuredClone(google.documents.get(documentsOf(google)[0]!.id))

describe('saveEntry', () => {
  it('ngày đầu tiên: tạo Nhật ký/2026/Tháng 12 và file có dòng ngày, dòng giờ, chữ đúng kiểu', async () => {
    const google = createFakeGoogle()
    const result = await save(google, { text: 'Dậy sớm' })

    expect(google.path(documentsOf(google)[0]!)).toBe('Nhật ký/2026/Tháng 12/27-12-2026')
    expect(content(google)).toMatchObject([
      { style: 'HEADING_1', text: 'Chủ Nhật, 27 tháng 12, 2026' },
      { style: 'HEADING_3', text: '07:45' },
      { style: 'NORMAL_TEXT', text: 'Dậy sớm' },
    ])
    expect(content(google)).toHaveLength(3)
    expect(result).toMatchObject({ status: 'saved', entry: { exists: true, blocks: [{ time: '07:45', text: 'Dậy sớm' }] } })
    expect(result.entry.link).toContain('docs.google.com')
  })

  it('lần sau trong ngày nối vào đúng file đó, không tạo thêm gì', async () => {
    const google = createFakeGoogle()
    await save(google, { text: 'Sáng' })
    await save(google, { text: 'Trưa\nhai dòng', now: NOON })

    expect(google.files).toHaveLength(4)
    await expect(readDay(google, '2026-12-27')).resolves.toMatchObject({
      blocks: [
        { time: '07:45', text: 'Sáng' },
        { time: '12:10', text: 'Trưa\nhai dòng' },
      ],
    })
  })

  it('ngày khác trong cùng tháng chỉ tạo thêm file', async () => {
    const google = createFakeGoogle()
    await save(google, { text: 'a' })
    await save(google, { text: 'b', date: '2026-12-26' })

    expect(google.files.filter((file) => file.mimeType === 'folder')).toHaveLength(3)
    expect(documentsOf(google).map((file) => file.name)).toEqual(['27-12-2026', '26-12-2026'])
    await expect(readDay(google, '2026-12-26')).resolves.toMatchObject({ blocks: [{ time: 'Viết bù 27/12, 07:45', text: 'b' }] })
  })

  it('báo đoạn sắp gửi trước khi gửi, để còn nhớ nếu mất mạng', async () => {
    const google = createFakeGoogle()
    const sent: PendingBlock[] = []
    const append = google.docs.append
    google.docs.append = async (...args) => {
      expect(sent).toEqual([{ time: '07:45', text: 'Sáng' }])
      await append(...args)
    }
    await save(google, { text: 'Sáng\n\n' }, sent)
    expect(sent).toHaveLength(1)
  })
})

describe('saveEntry: thử lại sau khi báo lỗi', () => {
  const attempt = { time: '07:45', text: 'Chiều nay' }
  async function arrived() {
    const google = createFakeGoogle()
    await save(google, { text: attempt.text })
    return google
  }

  it('đoạn đã tới nơi, chữ y cũ: coi như đã lưu, không ghi nữa', async () => {
    const google = await arrived()
    const before = content(google)
    const result = await save(google, { text: 'Chiều nay', attempt, now: LATER })
    expect(result).toMatchObject({ status: 'already-saved', entry: { blocks: [attempt] } })
    expect(content(google)).toEqual(before)
  })

  it('đoạn đã tới nơi, người viết chỉ gõ thêm phía sau: chỉ nối phần thêm', async () => {
    const google = await arrived()
    const sent: PendingBlock[] = []
    const result = await save(google, { text: 'Chiều nay\ntrời mưa', attempt, now: LATER }, sent)
    expect(result).toMatchObject({ status: 'saved', entry: { blocks: [attempt, { time: '09:00', text: 'trời mưa' }] } })
    expect(sent).toEqual([{ time: '09:00', text: 'trời mưa' }])
    await expect(readDay(google, '2026-12-27')).resolves.toMatchObject({ blocks: result.entry.blocks })
  })

  it.each(['Chiều qua', 'Chiều nayy', 'Hôm nay. Chiều nay'])('đoạn đã tới nơi nhưng bị sửa thành "%s": không nối', async (text) => {
    const google = await arrived()
    const before = content(google)
    const result = await save(google, { text, attempt, now: LATER })
    expect(result).toMatchObject({ status: 'needs-trim', entry: { blocks: [attempt] } })
    expect(content(google)).toEqual(before)
  })

  it('đoạn chưa tới nơi: nối bình thường, chữ chưa đổi thì giữ dòng giờ cũ', async () => {
    const same = await save(createFakeGoogle(), { text: 'Chiều nay', attempt, now: LATER })
    expect(same.entry.blocks).toEqual([attempt])
    const edited = await save(createFakeGoogle(), { text: 'Khác', attempt, now: LATER })
    expect(edited.entry.blocks).toEqual([{ time: '09:00', text: 'Khác' }])
  })
})

describe('số chữ và giờ viết', () => {
  it('ghi kèm file, cộng dồn, và đọc lại được', async () => {
    const google = createFakeGoogle()
    await save(google, { text: 'một hai ba' })
    await save(google, { text: 'bốn', now: NOON })

    expect(documentsOf(google)[0]!.appProperties).toMatchObject({ calloneWords: '4', calloneHours: '7,12' })
    await expect(listEntries(google)).resolves.toEqual([{ date: '2026-12-27', words: 4, hours: [7, 12] }])
  })

  it('chỉ giữ 30 giờ gần nhất', async () => {
    const google = createFakeGoogle()
    await save(google, { text: 'a' })
    documentsOf(google)[0]!.appProperties.calloneHours = Array(30).fill(1).join(',')
    await save(google, { text: 'b', now: NOON })
    const hours = documentsOf(google)[0]!.appProperties.calloneHours!.split(',')
    expect([hours.length, hours.at(-1)]).toEqual([30, '12'])
  })

  it('ghi nhãn lỗi thì bài vẫn coi như đã lưu', async () => {
    const google = createFakeGoogle()
    google.drive.updateProperties = async () => {
      throw new Error('hỏng')
    }
    await expect(save(google, { text: 'a' })).resolves.toMatchObject({ status: 'saved' })
  })
})

describe('Drive tìm kiếm chưa thấy file vừa tạo', () => {
  const known = (): KnownFiles => {
    const ids = new Map<string, string>()
    return { get: (date) => ids.get(date) ?? null, set: (date, id) => void ids.set(date, id) }
  }
  const input = (text: string) => ({ date: '2026-12-27', text, attempt: null, now: MORNING })

  it('lần lưu sau vẫn nối vào file đã biết, đọc lại cũng thấy', async () => {
    const google = createFakeGoogle()
    const files = known()
    await saveEntry(google, input('Sáng'), () => {}, files)
    google.drive.search = async () => []
    await saveEntry(google, input('Trưa'), () => {}, files)

    expect(documentsOf(google)).toHaveLength(1)
    const day = await readDay(google, '2026-12-27', files)
    expect(day.blocks.map((block) => block.text)).toEqual(['Sáng', 'Trưa'])
  })

  it('nhớ file ngay khi tạo, kể cả khi lần gửi chữ sau đó thất bại', async () => {
    const google = createFakeGoogle()
    const files = known()
    google.docs.append = async () => {
      throw new Error('mất mạng')
    }
    await expect(saveEntry(google, input('a'), () => {}, files)).rejects.toThrow('mất mạng')
    expect(files.get('2026-12-27')).toBe(documentsOf(google)[0]!.id)
  })

  it('file đã nhớ nằm trong thùng rác thì tạo file mới', async () => {
    const google = createFakeGoogle()
    const files = known()
    await saveEntry(google, input('Cũ'), () => {}, files)
    documentsOf(google)[0]!.trashed = true
    await saveEntry(google, input('Mới'), () => {}, files)
    expect(documentsOf(google)).toHaveLength(2)
    expect(files.get('2026-12-27')).toBe(documentsOf(google)[1]!.id)
  })
})

describe('readDay', () => {
  it('ngày chưa có file', async () => {
    await expect(readDay(createFakeGoogle(), '2026-12-27')).resolves.toEqual({ exists: false, link: null, blocks: [] })
  })
})
