import { describe, expect, it } from 'vitest'
import { groupSavedLists } from '@/modules/places/pages/home/groupSavedLists'
import type { SavedList } from '@/modules/places/storage'

const EDIT = 'quan-an-demo-token-2026a'
const VIEW = 'viewtoken-demo-000000001'

const saved = (overrides: Partial<SavedList> = {}): SavedList => ({
  listId: 'list-a',
  role: 'edit',
  token: EDIT,
  title: 'Huế',
  lastOpenedAt: 1,
  editLinkSaved: true,
  ...overrides,
})

function group(lists: SavedList[], usable: string[], options: { answered?: boolean; rotating?: string[] } = {}) {
  const { answered = true, rotating = [] } = options
  return groupSavedLists(lists, {
    answered,
    usable: (token) => usable.includes(token),
    rotating: (listId) => rotating.includes(listId),
  })
}

describe('groupSavedLists', () => {
  it('chia theo quyền, giữ thứ tự; link server không nhận thì xếp vào phần không mở được', () => {
    const own = saved()
    const received = saved({ listId: 'list-b', role: 'view', token: VIEW })
    const gone = saved({ listId: 'list-c', token: 'token-da-chet-0000000000' })
    expect(group([received, own, gone], [EDIT, VIEW])).toEqual({
      own: [{ list: own, role: 'edit', token: EDIT }],
      received: [{ list: received, role: 'view', token: VIEW }],
      dead: [{ list: gone, role: 'edit', token: gone.token }],
    })
  })

  it('link sửa đã chết mà còn link xem dùng được: hiện ở phần được gửi, mở bằng link xem', () => {
    const list = saved({ viewToken: VIEW })
    expect(group([list], [VIEW])).toEqual({ own: [], received: [{ list, role: 'view', token: VIEW }], dead: [] })
    // Link sửa còn sống thì luôn là danh sách của mình, không hiện hai lần.
    expect(group([list], [EDIT, VIEW])).toEqual({ own: [{ list, role: 'edit', token: EDIT }], received: [], dead: [] })
    // Cả hai đều chết.
    expect(group([list], []).dead).toEqual([{ list, role: 'edit', token: EDIT }])
  })

  it('chưa hỏi xong server, hoặc đang đổi link sửa dở: chưa kết luận link nào đã chết', () => {
    const list = saved({ viewToken: VIEW })
    const kept = { own: [{ list, role: 'edit' as const, token: EDIT }], received: [], dead: [] }
    expect(group([list], [], { answered: false })).toEqual(kept)
    expect(group([list], [VIEW], { rotating: ['list-a'] })).toEqual(kept)
  })
})
