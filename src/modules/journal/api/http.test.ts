import { describe, expect, it, vi } from 'vitest'
import { createGoogleRequest, type FetchLike } from '@/modules/journal/api/http'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status })

describe('createGoogleRequest', () => {
  it('gắn token, không dùng cache, trả JSON', async () => {
    const fetch = vi.fn<FetchLike>(async () => json({ ok: true }))
    const request = createGoogleRequest({ getToken: () => 'tok', onUnauthorized: () => {}, fetch })
    await expect(request('https://api.example/x')).resolves.toEqual({ ok: true })
    const init = fetch.mock.calls[0]![1]
    expect(new Headers(init.headers).get('Authorization')).toBe('Bearer tok')
    expect(init.cache).toBe('no-store')
  })

  it('chưa kết nối thì không gọi mạng', async () => {
    const fetch = vi.fn<FetchLike>(async () => json({}))
    const request = createGoogleRequest({ getToken: () => null, onUnauthorized: () => {}, fetch })
    await expect(request('https://api.example/x')).rejects.toMatchObject({ code: 'JN_NOT_CONNECTED' })
    expect(fetch).not.toHaveBeenCalled()
  })

  it('Google trả 401 thì bỏ phiên', async () => {
    const onUnauthorized = vi.fn<() => void>()
    const request = createGoogleRequest({ getToken: () => 'tok', onUnauthorized, fetch: async () => json({}, 401) })
    await expect(request('https://api.example/x')).rejects.toMatchObject({ code: 'JN_AUTH' })
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('mất mạng là lỗi network', async () => {
    const request = createGoogleRequest({
      getToken: () => 'tok',
      onUnauthorized: () => {},
      fetch: async () => {
        throw new TypeError('Failed to fetch')
      },
    })
    await expect(request('https://api.example/x')).rejects.toMatchObject({ kind: 'network' })
  })

  it('treo quá hạn thì báo lỗi mạng, không chờ mãi', async () => {
    const request = createGoogleRequest({
      getToken: () => 'tok',
      onUnauthorized: () => {},
      timeoutMs: 10,
      fetch: (_url, init) =>
        new Promise((_resolve, reject) => init.signal?.addEventListener('abort', () => reject(init.signal?.reason))),
    })
    await expect(request('https://api.example/x')).rejects.toMatchObject({ kind: 'network' })
  }, 2_000)
})
