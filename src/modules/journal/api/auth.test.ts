import { describe, expect, it } from 'vitest'
import { buildAuthUrl, DRIVE_SCOPE, hasAuthResponse, readAuthResponse } from '@/modules/journal/api/auth'

const request = { state: 'abc', returnTo: '/journal', saveDate: null }
const base = { clientId: 'cid', redirectUri: 'https://app.example/journal', state: 'abc' }

describe('buildAuthUrl', () => {
  it('xin token quyền drive.file, lần đầu cho chọn tài khoản', () => {
    const url = new URL(buildAuthUrl({ ...base, loginHint: null }))
    expect(url.origin + url.pathname).toBe('https://accounts.google.com/o/oauth2/v2/auth')
    expect(Object.fromEntries(url.searchParams)).toMatchObject({
      client_id: 'cid',
      redirect_uri: 'https://app.example/journal',
      response_type: 'token',
      scope: DRIVE_SCOPE,
      state: 'abc',
      prompt: 'select_account',
    })
  })

  it('đã biết tài khoản thì gửi login_hint và không hỏi chọn lại', () => {
    const url = new URL(buildAuthUrl({ ...base, loginHint: 'a@gmail.com' }))
    expect(url.searchParams.get('login_hint')).toBe('a@gmail.com')
    expect(url.searchParams.has('prompt')).toBe(false)
  })
})

describe('readAuthResponse', () => {
  const ok = `#access_token=tok&token_type=Bearer&expires_in=3599&state=abc&scope=${encodeURIComponent(DRIVE_SCOPE)}`

  it('đúng state thì kết nối, coi token hết hạn sớm một phút', () => {
    expect(hasAuthResponse(ok)).toBe(true)
    expect(readAuthResponse(ok, request, 1_000)).toEqual({
      kind: 'connected',
      token: 'tok',
      expiresAt: 1_000 + 3_599_000 - 60_000,
      request,
    })
  })

  it('sai state hoặc không phải lần kết nối của app này thì bỏ qua', () => {
    expect(readAuthResponse(ok.replace('state=abc', 'state=xyz'), request, 0).kind).toBe('ignored')
    expect(readAuthResponse(ok, null, 0).kind).toBe('ignored')
    expect(hasAuthResponse('#muc-luc')).toBe(false)
  })

  it('từ chối quyền, hoặc token không có quyền Drive, là denied', () => {
    expect(readAuthResponse('#error=access_denied&state=abc', request, 0).kind).toBe('denied')
    expect(readAuthResponse('#access_token=t&state=abc&scope=email', request, 0).kind).toBe('denied')
  })
})
