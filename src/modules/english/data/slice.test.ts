import { describe, expect, it } from 'vitest'
import { createSlice } from '@/modules/english/data/slice'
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

const readList = (raw: unknown): readonly string[] =>
  Array.isArray(raw) ? raw.filter((item): item is string => typeof item === 'string') : []

const open = (backend: KeyValueStore, eventTarget: EventTarget | null = null, key = 'notes') =>
  createSlice(key, readList, { storage: createModuleStorage('english', backend), eventTarget })

const add = (item: string) => (current: readonly string[]) => [...current, item]

describe('createSlice', () => {
  it('ghi vào khóa riêng và mở lại vẫn còn', () => {
    const backend = memory()
    open(backend).update(add('a'))
    expect(backend.data.get('callone:english:notes')).toBe('["a"]')
    expect(open(backend).get()).toEqual(['a'])
  })

  it('không đổi thì trả cùng tham chiếu, không ghi, không báo', () => {
    const backend = memory()
    const slice = open(backend)
    let calls = 0
    slice.subscribe(() => calls++)
    expect(slice.get()).toBe(slice.get())
    slice.update((current) => current)
    expect(calls).toBe(0)
    expect(backend.data.size).toBe(0)
    slice.update(add('a'))
    expect(calls).toBe(1)
    expect(slice.get()).toBe(slice.get())
  })

  it('không đè phần tab khác vừa ghi', () => {
    const backend = memory()
    const mine = open(backend)
    mine.update(add('a'))
    open(backend).update(add('b'))
    mine.update(add('c'))
    expect(open(backend).get()).toEqual(['a', 'b', 'c'])
  })

  it('sự kiện storage đúng khóa thì đọc lại và báo; khóa khác thì thôi', () => {
    const backend = memory()
    const events = new EventTarget()
    const mine = open(backend, events)
    let calls = 0
    const unsubscribe = mine.subscribe(() => calls++)
    const fire = (key: string | null) => events.dispatchEvent(Object.assign(new Event('storage'), { key }))
    expect(mine.get()).toEqual([])

    open(backend).update(add('a'))
    fire('callone:english:progress')
    expect(calls).toBe(0)
    fire('callone:english:notes')
    expect(calls).toBe(1)
    expect(mine.get()).toEqual(['a'])

    backend.data.clear()
    fire(null)
    expect(mine.get()).toEqual([])
    unsubscribe()
    fire(null)
    expect(calls).toBe(2)
  })

  it('dữ liệu hỏng thì về mặc định, ghi đè được', () => {
    const backend = memory({ 'callone:english:notes': '{' })
    const slice = open(backend)
    expect(slice.get()).toEqual([])
    slice.update(add('a'))
    expect(slice.get()).toEqual(['a'])
    expect(open(memory({ 'callone:english:notes': '["a",3,null]' })).get()).toEqual(['a'])
  })

  it('trình duyệt chặn lưu thì dùng bản trong bộ nhớ', () => {
    const blocked: KeyValueStore = {
      getItem: () => {
        throw new Error('chặn')
      },
      setItem: () => {
        throw new Error('chặn')
      },
      removeItem: () => {},
    }
    const slice = open(blocked)
    slice.update(add('a'))
    slice.update(add('b'))
    expect(slice.get()).toEqual(['a', 'b'])
  })

  it('ghi slice không đụng tới một ký tự nào của bốn khóa đang có', () => {
    // Cố ý viết khác cách JSON.stringify viết ra: ghi lại là lộ ngay.
    const old = {
      'callone:english:progress': '{ "rice": {"status":"known","since":"2026-12-20"}, "lạ": 1 }',
      'callone:english:words': '[ {"id":"u1","en":"deploy","vi":"triển khai","thừa":true} ]',
      'callone:english:settings': '{"newPerDay":10, "autoSpeak":false}',
      'callone:english:days': '["2026-12-20", "2026-12-19"]',
    }
    const backend = memory(old)
    for (const key of ['talk', 'phrases', 'listen', 'quick']) open(backend, null, key).update(add(key))

    for (const [key, value] of Object.entries(old)) expect(backend.data.get(key)).toBe(value)
    const store = createEnglishStore({ storage: createModuleStorage('english', backend), eventTarget: null })
    expect(store.getState().days).toEqual(['2026-12-19', '2026-12-20'])
  })
})
