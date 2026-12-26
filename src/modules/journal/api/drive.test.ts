import { describe, expect, it } from 'vitest'
import { createDrive, searchQuery } from '@/modules/journal/api/drive'
import { journalError } from '@/modules/journal/api/errors'
import type { GoogleRequest } from '@/modules/journal/api/http'

function fake(...responses: unknown[]) {
  const calls: { url: string; init: RequestInit; body: unknown }[] = []
  const request = (async (url: string, init: RequestInit = {}) => {
    calls.push({ url, init, body: typeof init.body === 'string' ? JSON.parse(init.body) : undefined })
    return responses.shift() ?? {}
  }) as GoogleRequest
  return { drive: createDrive(request), calls }
}

describe('searchQuery', () => {
  it('ghép các nhãn, thoát dấu nháy, bỏ file trong thùng rác', () => {
    expect(searchQuery({ a: "x'y", b: '2' })).toBe(
      "appProperties has { key='a' and value='x\\'y' } and appProperties has { key='b' and value='2' } and trashed = false",
    )
  })
})

describe('Drive', () => {
  it('tìm đi hết các trang', async () => {
    const { drive, calls } = fake({ files: [{ id: '1' }], nextPageToken: 'p2' }, { files: [{ id: '2' }] })
    await expect(drive.search({ k: 'v' })).resolves.toEqual([{ id: '1' }, { id: '2' }])
    expect(new URL(calls[1]!.url).searchParams.get('pageToken')).toBe('p2')
    expect(new URL(calls[0]!.url).searchParams.get('orderBy')).toBe('createdTime')
  })

  it('tạo thư mục gốc và file Docs trong thư mục', async () => {
    const { drive, calls } = fake({ id: 'f' }, { id: 'd' })
    await drive.createFolder('Nhật ký', null, { k: 'root' })
    await drive.createDocument('27-12-2026', 'f', { k: 'entry' })
    expect(calls[0]!.body).toEqual({ name: 'Nhật ký', mimeType: 'application/vnd.google-apps.folder', appProperties: { k: 'root' } })
    expect(calls[1]!.body).toEqual({
      name: '27-12-2026',
      mimeType: 'application/vnd.google-apps.document',
      parents: ['f'],
      appProperties: { k: 'entry' },
    })
    expect(calls[1]!.init.method).toBe('POST')
  })

  it('cập nhật nhãn bằng PATCH và đọc email tài khoản', async () => {
    const { drive, calls } = fake({}, { user: { emailAddress: 'a@gmail.com' } })
    await drive.updateProperties('d', { calloneWords: '12' })
    await expect(drive.getAccountEmail()).resolves.toBe('a@gmail.com')
    expect(calls[0]!.url).toContain('/drive/v3/files/d')
    expect(calls[0]!.init.method).toBe('PATCH')
    expect(calls[0]!.body).toEqual({ appProperties: { calloneWords: '12' } })
  })

  it('đọc một file theo id; đã xóa hoặc ở thùng rác thì coi như không có', async () => {
    const { drive, calls } = fake({ id: 'a', name: 'x', trashed: false }, { id: 'b', name: 'y', trashed: true })
    await expect(drive.getFile('a')).resolves.toEqual({ id: 'a', name: 'x' })
    await expect(drive.getFile('b')).resolves.toBeNull()
    expect(calls[0]!.url).toContain('/drive/v3/files/a?fields=')
    expect(calls[0]!.url).toContain('trashed')

    const failing = (status: number) =>
      createDrive((async () => {
        throw journalError('JN_DRIVE', status)
      }) as GoogleRequest)
    await expect(failing(404).getFile('c')).resolves.toBeNull()
    await expect(failing(500).getFile('c')).rejects.toMatchObject({ code: 'JN_DRIVE' })
  })
})
