import { describe, expect, it, vi } from 'vitest'
import { collectWarnings, gateFor, readCallback, runSignedIn, runSignOut } from '@/app/account/session'
import type { Account } from '@/shared/lib/auth'
import type { AccountHooks } from '@/shared/types/module'

const account: Account = { id: 'b', name: 'B', avatarUrl: null, email: null }

function setup(owner: string | null, hooks: AccountHooks[]) {
  const log: string[] = []
  let current = owner
  const deps = {
    loadHooks: async () => hooks,
    getOwnerId: () => current,
    setOwnerId: (id: string) => {
      current = id
      log.push(`set:${id}`)
    },
    clearOwnerId: () => {
      current = null
      log.push('clear')
    },
    signOut: async () => void log.push('signOut'),
    broadcast: () => void log.push('broadcast'),
    currentAccount: (): Account | null => account,
    confirmSwitch: async (warnings: string[]) => {
      log.push(`ask:${warnings.join()}`)
      return true
    },
  }
  return { log, deps }
}

const recorder = (log: () => string[]): AccountHooks => ({
  onSignedIn: () => void log().push('in'),
  onSignOut: () => void log().push('out'),
})

describe('đăng nhập', () => {
  it.each([
    ['máy chưa của ai', null],
    ['đúng chủ máy', 'b'],
  ])('%s: không xóa gì, ghi chủ máy rồi mới đồng bộ', async (_name, owner) => {
    const { log, deps } = setup(owner, [recorder(() => log)])
    await runSignedIn(account, deps)
    expect(log).toEqual(['set:b', 'broadcast', 'in'])
  })

  it('đổi tài khoản: xóa dữ liệu chủ cũ trước', async () => {
    const { log, deps } = setup('a', [recorder(() => log)])
    await runSignedIn(account, deps)
    expect(log).toEqual(['out', 'set:b', 'broadcast', 'in'])
  })

  it('xóa dữ liệu chủ cũ bị lỗi thì không đổi chủ, không đồng bộ', async () => {
    const onSignedIn = vi.fn<(account: Account) => void>()
    const { log, deps } = setup('a', [{ onSignOut: () => Promise.reject(new Error('x')), onSignedIn }])
    await expect(runSignedIn(account, deps)).rejects.toThrow('x')
    expect(log).toEqual([])
    expect(onSignedIn).not.toHaveBeenCalled()
  })

  const dirty = (log: () => string[]): AccountHooks => ({ ...recorder(log), unsavedWarning: () => 'còn nháp' })

  it('đổi tài khoản mà còn phần chưa lưu: hỏi trước, đồng ý thì dọn', async () => {
    const { log, deps } = setup('a', [dirty(() => log)])
    await runSignedIn(account, deps)
    expect(log).toEqual(['ask:còn nháp', 'out', 'set:b', 'broadcast', 'in'])
  })

  it('không đồng ý: không xóa gì, giữ chủ máy cũ, bỏ phiên mới', async () => {
    const { log, deps } = setup('a', [dirty(() => log)])
    await runSignedIn(account, { ...deps, confirmSwitch: async () => false })
    expect(log).toEqual(['signOut'])
    expect(deps.getOwnerId()).toBe('a')
  })

  it('đúng chủ máy thì không hỏi dù còn phần chưa lưu', async () => {
    const { log, deps } = setup('b', [dirty(() => log)])
    await runSignedIn(account, deps)
    expect(log).toEqual(['set:b', 'broadcast', 'in'])
  })

  it('trong lúc đang hỏi mà phiên đã đổi (tab khác đăng xuất) thì không làm gì nữa', async () => {
    const { log, deps } = setup('a', [dirty(() => log)])
    await runSignedIn(account, { ...deps, currentAccount: () => null })
    expect(log).toEqual(['ask:còn nháp'])
  })

  it('tab khác đã đổi chủ trong lúc đang hỏi thì không xóa dữ liệu chủ mới', async () => {
    const { log, deps } = setup('a', [dirty(() => log)])
    const confirmSwitch = async () => {
      deps.setOwnerId('b')
      return true
    }
    await runSignedIn(account, { ...deps, confirmSwitch })
    expect(log).toEqual(['set:b', 'set:b', 'broadcast', 'in'])
  })

  it('một module đồng bộ lỗi không chặn module khác', async () => {
    const onSignedIn = vi.fn<(account: Account) => void>()
    const { deps } = setup(null, [{ onSignedIn: () => Promise.reject(new Error('x')) }, { onSignedIn }])
    await runSignedIn(account, deps)
    expect(onSignedIn).toHaveBeenCalledWith(account)
  })
})

describe('đăng xuất', () => {
  it('xóa dữ liệu, bỏ chủ máy, bỏ phiên, báo các store đọc lại', async () => {
    const { log, deps } = setup('b', [recorder(() => log)])
    await runSignOut(deps)
    expect(log).toEqual(['out', 'clear', 'signOut', 'broadcast'])
  })

  it('xóa lỗi thì vẫn giữ chủ máy và phiên', async () => {
    const { log, deps } = setup('b', [{ onSignOut: () => Promise.reject(new Error('x')) }])
    await expect(runSignOut(deps)).rejects.toThrow('x')
    expect(log).toEqual([])
  })

  const failing = () => Promise.reject(new Error('x'))

  it('bỏ phiên lỗi: trả lại chủ máy và đồng bộ lại để kéo dữ liệu đã xóa về', async () => {
    const { log, deps } = setup('b', [recorder(() => log)])
    await expect(runSignOut({ ...deps, signOut: failing })).rejects.toThrow('x')
    expect(log).toEqual(['out', 'clear', 'set:b', 'broadcast', 'in'])
    expect(deps.getOwnerId()).toBe('b')
  })

  it('bỏ phiên lỗi khi phiên đã hết hạn: vẫn trả lại chủ máy', async () => {
    const { log, deps } = setup('a', [recorder(() => log)])
    await expect(runSignOut({ ...deps, signOut: failing, currentAccount: () => null })).rejects.toThrow('x')
    expect(log).toEqual(['out', 'clear', 'set:a', 'broadcast'])
  })

  it('gom cảnh báo của các module', () => {
    expect(collectWarnings([{ unsavedWarning: () => 'một' }, {}, { unsavedWarning: () => null }])).toEqual(['một'])
  })
})

describe('màn khóa', () => {
  const signedIn = { status: 'signed-in', account } as const
  it.each([
    [{ status: 'loading' }, null, 'loading'],
    [{ status: 'signed-out' }, null, 'locked'],
    // Offline hay phiên hết hạn: máy còn chủ thì không khóa.
    [{ status: 'loading' }, 'a', 'open'],
    [{ status: 'signed-out' }, 'a', 'open'],
    [signedIn, null, 'open'],
    [signedIn, 'b', 'open'],
    // Đổi tài khoản: chờ xóa xong dữ liệu chủ cũ.
    [signedIn, 'a', 'loading'],
  ] as const)('%o, chủ máy %s: %s', (auth, owner, expected) => {
    expect(gateFor(auth, owner)).toBe(expected)
  })
})

describe('Google chuyển về', () => {
  it('lấy code, phân biệt từ chối và hỏng', () => {
    expect(readCallback('https://x.test/auth/callback?code=abc')).toEqual({ code: 'abc' })
    expect(readCallback('https://x.test/auth/callback?error=access_denied')).toEqual({ error: 'denied' })
    expect(readCallback('https://x.test/auth/callback?error=server_error')).toEqual({ error: 'failed' })
    expect(readCallback('https://x.test/auth/callback')).toEqual({ error: 'failed' })
  })
})
