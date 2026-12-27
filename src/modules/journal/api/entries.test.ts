import { describe, expect, it } from 'vitest'
import { listEntries, readDay, saveEntry, type KnownFiles } from '@/modules/journal/api/entries'
import { createFakeGoogle } from '@/modules/journal/api/testing/fakeGoogle'
import type { QueuedBlock } from '@/modules/journal/domain/entry'

const block = (text: string, time = '07:45', sent = false): QueuedBlock => ({ time, text, sent })

type Google = ReturnType<typeof createFakeGoogle>

const save = (google: Google, text: string, time = '07:45', date = '2026-12-27') =>
  saveEntry(google, { date, block: block(text, time) }, () => {})

const documentsOf = (google: Google) => google.files.filter((file) => file.mimeType === 'document')
const content = (google: Google) => structuredClone(google.documents.get(documentsOf(google)[0]!.id))

describe('saveEntry', () => {
  it('ngày đầu tiên: tạo Nhật ký/2026/Tháng 12 và file có dòng ngày, dòng giờ, chữ đúng kiểu', async () => {
    const google = createFakeGoogle()
    const entry = await save(google, 'Dậy sớm')

    expect(google.path(documentsOf(google)[0]!)).toBe('Nhật ký/2026/Tháng 12/27-12-2026')
    expect(content(google)).toMatchObject([
      { style: 'HEADING_1', text: 'Chủ Nhật, 27 tháng 12, 2026' },
      { style: 'HEADING_3', text: '07:45' },
      { style: 'NORMAL_TEXT', text: 'Dậy sớm' },
    ])
    expect(content(google)).toHaveLength(3)
    expect(entry).toMatchObject({ exists: true, blocks: [{ time: '07:45', text: 'Dậy sớm' }] })
    expect(entry.link).toContain('docs.google.com')
  })

  it('lần sau trong ngày nối vào đúng file đó, giữ giờ của từng đoạn', async () => {
    const google = createFakeGoogle()
    await save(google, 'Sáng')
    await save(google, 'Trưa\nhai dòng', '12:10')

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
    await save(google, 'a')
    await save(google, 'b', 'Viết bù 27/12, 07:45', '2026-12-26')

    expect(google.files.filter((file) => file.mimeType === 'folder')).toHaveLength(3)
    expect(documentsOf(google).map((file) => file.name)).toEqual(['27-12-2026', '26-12-2026'])
    await expect(readDay(google, '2026-12-26')).resolves.toMatchObject({ blocks: [{ time: 'Viết bù 27/12, 07:45', text: 'b' }] })
  })

  it('báo sắp gửi trước khi gửi, để còn nhớ nếu mất mạng', async () => {
    const google = createFakeGoogle()
    let announced = false
    const append = google.docs.append
    google.docs.append = async (...args) => {
      expect(announced).toBe(true)
      await append(...args)
    }
    await saveEntry(google, { date: '2026-12-27', block: block('Sáng') }, () => {
      announced = true
    })
    expect(announced).toBe(true)
  })
})

describe('saveEntry: gửi lại sau khi báo lỗi', () => {
  it('đoạn đã từng gửi và đã nằm trong file: không ghi nữa', async () => {
    const google = createFakeGoogle()
    await save(google, 'Chiều nay')
    const before = content(google)
    const entry = await saveEntry(google, { date: '2026-12-27', block: block('Chiều nay', '07:45', true) }, () => {})
    expect(entry.blocks).toEqual([{ time: '07:45', text: 'Chiều nay' }])
    expect(content(google)).toEqual(before)
  })

  it('đoạn đã từng gửi nhưng chưa tới nơi: nối bình thường', async () => {
    const entry = await saveEntry(createFakeGoogle(), { date: '2026-12-27', block: block('a', '07:45', true) }, () => {})
    expect(entry.blocks).toEqual([{ time: '07:45', text: 'a' }])
  })

  it('hai đoạn giống hệt nhau chưa gửi lần nào: ghi cả hai', async () => {
    const google = createFakeGoogle()
    await save(google, 'ok')
    expect((await save(google, 'ok')).blocks).toHaveLength(2)
  })
})

describe('số chữ và giờ viết', () => {
  it('ghi kèm file theo giờ viết chứ không theo giờ đẩy lên, cộng dồn, và đọc lại được', async () => {
    const google = createFakeGoogle()
    await save(google, 'một hai ba')
    await save(google, 'bốn', '12:10')

    expect(documentsOf(google)[0]!.appProperties).toMatchObject({ calloneWords: '4', calloneHours: '7,12' })
    await expect(listEntries(google)).resolves.toEqual([{ date: '2026-12-27', words: 4, hours: [7, 12] }])
  })

  it('chỉ giữ 30 giờ gần nhất', async () => {
    const google = createFakeGoogle()
    await save(google, 'a')
    documentsOf(google)[0]!.appProperties.calloneHours = Array(30).fill(1).join(',')
    await save(google, 'b', '12:10')
    const hours = documentsOf(google)[0]!.appProperties.calloneHours!.split(',')
    expect([hours.length, hours.at(-1)]).toEqual([30, '12'])
  })

  it('ghi nhãn lỗi thì bài vẫn coi như đã lưu', async () => {
    const google = createFakeGoogle()
    google.drive.updateProperties = async () => {
      throw new Error('hỏng')
    }
    await expect(save(google, 'a')).resolves.toMatchObject({ exists: true })
  })
})

describe('Drive tìm kiếm chưa thấy file vừa tạo', () => {
  const known = (): KnownFiles => {
    const ids = new Map<string, string>()
    return { get: (date) => ids.get(date) ?? null, set: (date, id) => void ids.set(date, id) }
  }
  const input = (text: string) => ({ date: '2026-12-27', block: block(text) })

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
