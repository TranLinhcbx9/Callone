import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, type Word } from '@/modules/english/domain/types'
import { createEnglishStore } from '@/modules/english/storage'
import { createModuleStorage, type KeyValueStore } from '@/shared/lib/storage'

function memory(initial: Record<string, string> = {}): KeyValueStore & { data: Map<string, string> } {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  }
}

const open = (backend: KeyValueStore, eventTarget: EventTarget | null = null) =>
  createEnglishStore({ storage: createModuleStorage('english', backend), eventTarget })

const learning = { status: 'learning', box: 2, due: '2026-12-30', since: '2026-12-27' } as const
const own = (id: string): Word => ({ id, en: id, vi: `nghĩa ${id}`, topicId: 'mine' })

describe('dữ liệu học trên máy', () => {
  it('mở lại app vẫn còn tiến độ, từ tự thêm, cài đặt và ngày học', () => {
    const backend = memory()
    const store = open(backend)
    store.setProgress('rice', learning)
    store.saveWord(own('u1'))
    store.updateSettings({ newPerDay: 10 })
    store.recordDay('2026-12-27')

    expect(open(backend).getState()).toEqual({
      progress: { rice: learning },
      words: [own('u1')],
      settings: { ...DEFAULT_SETTINGS, newPerDay: 10 },
      days: ['2026-12-27'],
    })
  })

  it('phần hỏng bị bỏ, phần lành giữ nguyên', () => {
    const backend = memory({
      'callone:english:progress': JSON.stringify({
        rice: learning,
        tea: { status: 'learning', box: 99, due: '2026-12-30', since: '2026-12-27' },
        milk: { status: 'learning', box: 1, due: 'mai', since: '2026-12-27' },
        egg: { status: 'known', since: '2026-12-27' },
        salt: null,
      }),
      'callone:english:words': JSON.stringify([own('u1'), { id: 'u2', en: '  ', vi: 'x' }, 'rác', own('u1')]),
      'callone:english:settings': JSON.stringify({ newPerDay: 7, autoSpeak: 'có', disabledTopics: ['food', 3] }),
      'callone:english:days': '{"không phải": "mảng"}',
    })
    expect(open(backend).getState()).toEqual({
      progress: { rice: learning, egg: { status: 'known', since: '2026-12-27' } },
      words: [own('u1')],
      settings: { ...DEFAULT_SETTINGS, disabledTopics: ['food'] },
      days: [],
    })
  })

  it('JSON hỏng hẳn thì về mặc định', () => {
    const store = open(memory({ 'callone:english:progress': '{', 'callone:english:settings': 'x' }))
    expect(store.getState()).toEqual({ progress: {}, words: [], settings: DEFAULT_SETTINGS, days: [] })
  })

  it('không đổi thì trả cùng một tham chiếu', () => {
    const store = open(memory())
    store.setProgress('rice', learning)
    expect(store.getState()).toBe(store.getState())
    const before = store.getState()
    store.recordDay('2026-12-27')
    const after = store.getState()
    store.recordDay('2026-12-27')
    expect(store.getState()).toBe(after)
    expect(after.progress).toBe(before.progress)
  })

  it('không đè tiến độ mà tab khác vừa ghi', () => {
    const backend = memory()
    const mine = open(backend)
    mine.setProgress('rice', learning)
    open(backend).setProgress('tea', learning)
    mine.setProgress('milk', learning)

    expect(Object.keys(open(backend).getState().progress).sort()).toEqual(['milk', 'rice', 'tea'])
  })

  it('xóa từ rồi hoàn tác thì từ và tiến độ trở lại đúng chỗ', () => {
    const store = open(memory())
    store.saveWord(own('u1'))
    store.saveWord(own('u2'))
    store.saveWord(own('u3'))
    store.setProgress('u2', learning)

    const removed = store.removeWord('u2')!
    expect(store.getState().words.map((w) => w.id)).toEqual(['u1', 'u3'])
    expect(store.getState().progress).toEqual({})

    store.restoreWord(removed)
    expect(store.getState().words.map((w) => w.id)).toEqual(['u1', 'u2', 'u3'])
    expect(store.getState().progress).toEqual({ u2: learning })
    expect(store.removeWord('không-có')).toBeNull()
  })

  it('sửa từ thì giữ chỗ và tiến độ', () => {
    const store = open(memory())
    store.saveWord(own('u1'))
    store.saveWord(own('u2'))
    store.setProgress('u1', learning)
    store.saveWord({ ...own('u1'), vi: 'nghĩa mới' })
    expect(store.getState().words.map((w) => w.vi)).toEqual(['nghĩa mới', 'nghĩa u2'])
    expect(store.getState().progress).toEqual({ u1: learning })
  })

  it('học lại từ đầu là bỏ tiến độ của từ đó', () => {
    const store = open(memory())
    store.setProgress('rice', { status: 'known', since: '2026-12-27' })
    store.setProgress('rice', null)
    expect(store.getState().progress).toEqual({})
  })

  it('tab khác ghi thì đọc lại và báo cho màn hình', () => {
    const backend = memory()
    const events = new EventTarget()
    const mine = open(backend, events)
    let calls = 0
    mine.subscribe(() => calls++)
    mine.getState()

    open(backend).setProgress('rice', learning)
    events.dispatchEvent(Object.assign(new Event('storage'), { key: 'callone:journal:drafts' }))
    expect(calls).toBe(0)
    events.dispatchEvent(Object.assign(new Event('storage'), { key: 'callone:english:progress' }))
    expect(calls).toBe(1)
    expect(mine.getState().progress).toEqual({ rice: learning })
  })

  it('trình duyệt chặn lưu thì vẫn học được trong phiên này', () => {
    const blocked: KeyValueStore = {
      getItem: () => {
        throw new Error('chặn')
      },
      setItem: () => {
        throw new Error('chặn')
      },
      removeItem: () => {},
    }
    const store = open(blocked)
    store.setProgress('rice', learning)
    store.setProgress('tea', learning)
    expect(Object.keys(store.getState().progress)).toEqual(['rice', 'tea'])
  })
})
