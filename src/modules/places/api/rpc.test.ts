// expect(giá trị, thông điệp) là cú pháp hợp lệ của Vitest, còn rule valid-expect của plugin chỉ biết Jest.
/* oxlint-disable vitest/valid-expect */
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { PlaceInput } from '@/modules/places/domain/types'
import { AppError } from '@/shared/lib/errors'

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn<(fn: string, args: object) => Promise<unknown>>() }))
vi.mock('@/shared/lib/supabase', () => ({ supabase: { rpc } }))

// Import sau khi mock để rpc.ts không tạo client Supabase thật.
import * as api from '@/modules/places/api/rpc'

const TOKEN = 'quan-an-demo-token-2026a'
const NEW_TOKEN = 'abcdefghijklmnopqrstuvwx'
const ID = '11111111-1111-4111-8111-111111111111'
const OP = '22222222-2222-4222-8222-222222222222'

const SNAPSHOT = {
  v: 1,
  role: 'edit',
  list: {
    id: 'list-1',
    title: 'Ăn gì ở Huế',
    view_token: 'viewtoken-demo-000000001',
    view_version: 1,
    updated_at: '2026-12-27T03:00:00+00:00',
  },
  places: [],
}

const input: PlaceInput = {
  name: 'Bún bò',
  city: 'Huế',
  status: 'eaten',
  rating: 4,
  dish: null,
  priceBand: null,
  mealTimes: ['morning'],
  tags: [],
  address: null,
  mapsUrl: null,
  lat: null,
  lng: null,
  visitedMonth: null,
  note: null,
  hidden: false,
}

/** Token giả hợp lệ (24 ký tự) theo chỉ số. */
const tokenOf = (index: number) => `tok-${String(index).padStart(3, '0')}-`.padEnd(24, 'x')

const summaryRow = (token: string) => ({ token, id: `id-${token}`, role: 'view', title: 'x', place_count: 1 })

function respond(data: unknown) {
  rpc.mockResolvedValueOnce({ data, error: null, status: 200 })
}

function respondError(error: unknown, status: number) {
  rpc.mockResolvedValueOnce({ data: null, error, status })
}

/** Tên hàm và tham số của lần gọi supabase.rpc gần nhất. */
function lastCall(): { name: string; args: Record<string, unknown>; argCount: number } {
  const call = rpc.mock.calls[rpc.mock.calls.length - 1] as unknown[]
  return { name: call[0] as string, args: call[1] as Record<string, unknown>, argCount: call.length }
}

beforeEach(() => {
  rpc.mockReset()
})

describe('tham số gửi lên', () => {
  it('pl_create_list: cắt khoảng trắng tên, gửi đúng token được đưa; luôn POST (không có tùy chọn thứ ba)', async () => {
    respond(SNAPSHOT)
    const list = await api.createList({ title: '  Ăn gì ở Huế  ', token: TOKEN })
    expect(lastCall()).toEqual({
      name: 'pl_create_list',
      args: { p_title: 'Ăn gì ở Huế', p_token: TOKEN },
      argCount: 2,
    })
    expect(list).toMatchObject({ role: 'edit', id: 'list-1', title: 'Ăn gì ở Huế' })
  })

  it('pl_get_list, pl_delete_place, pl_rename_list', async () => {
    for (let i = 0; i < 3; i++) respond(SNAPSHOT)
    await api.getList(TOKEN)
    expect(lastCall()).toEqual({ name: 'pl_get_list', args: { p_token: TOKEN }, argCount: 2 })
    await api.deletePlace({ token: TOKEN, placeId: ID })
    expect(lastCall()).toEqual({ name: 'pl_delete_place', args: { p_token: TOKEN, p_place_id: ID }, argCount: 2 })
    await api.renameList({ token: TOKEN, title: ' Quán mới ' })
    expect(lastCall()).toEqual({ name: 'pl_rename_list', args: { p_token: TOKEN, p_title: 'Quán mới' }, argCount: 2 })
  })

  it('pl_save_place: tạo mới không gửi p_expected_version, sửa thì gửi; p_data đúng tên cột', async () => {
    respond(SNAPSHOT)
    await api.savePlace({ token: TOKEN, placeId: ID, input, expectedVersion: null })
    expect(lastCall().name).toBe('pl_save_place')
    expect(lastCall().args).toEqual({
      p_token: TOKEN,
      p_place_id: ID,
      p_data: {
        name: 'Bún bò',
        city: 'Huế',
        status: 'eaten',
        rating: 4,
        meal_times: ['morning'],
        tags: [],
        hidden: false,
      },
    })
    expect('p_expected_version' in lastCall().args).toBe(false)

    respond(SNAPSHOT)
    await api.savePlace({ token: TOKEN, placeId: ID, input, expectedVersion: 3 })
    expect(lastCall().args.p_expected_version).toBe(3)
  })

  it('pl_set_map_card, pl_rotate_view, pl_rotate_edit', async () => {
    for (let i = 0; i < 3; i++) respond(SNAPSHOT)
    await api.setMapCard({ token: TOKEN, placeId: ID, ok: false, expectedVersion: 2 })
    expect(lastCall()).toEqual({
      name: 'pl_set_map_card',
      args: { p_token: TOKEN, p_place_id: ID, p_ok: false, p_expected_version: 2 },
      argCount: 2,
    })
    await api.rotateView({ token: TOKEN, expectedVersion: 1, opId: OP })
    expect(lastCall()).toEqual({
      name: 'pl_rotate_view',
      args: { p_token: TOKEN, p_expected_version: 1, p_op_id: OP },
      argCount: 2,
    })
    await api.rotateEdit({ token: TOKEN, newToken: NEW_TOKEN })
    expect(lastCall()).toEqual({
      name: 'pl_rotate_edit',
      args: { p_token: TOKEN, p_new_token: NEW_TOKEN },
      argCount: 2,
    })
  })

  it('pl_delete_list không trả gì', async () => {
    respond(null)
    expect(await api.deleteList(TOKEN)).toBeUndefined()
    expect(lastCall()).toEqual({ name: 'pl_delete_list', args: { p_token: TOKEN }, argCount: 2 })
  })
})

describe('pl_get_lists', () => {
  it('không gọi khi rỗng, bỏ token trùng, giữ thứ tự đầu vào', async () => {
    expect(await api.getLists([])).toEqual([])
    expect(rpc).not.toHaveBeenCalled()

    respond([summaryRow(tokenOf(2)), summaryRow(tokenOf(1))])
    const result = await api.getLists([tokenOf(2), tokenOf(1), tokenOf(2)])
    expect(lastCall()).toEqual({ name: 'pl_get_lists', args: { p_tokens: [tokenOf(2), tokenOf(1)] }, argCount: 2 })
    expect(result.map((item) => item.token)).toEqual([tokenOf(2), tokenOf(1)])
    expect(result[0]).toMatchObject({ role: 'view', placeCount: 1 })
  })

  it('chia lô 50, gộp đúng thứ tự, không token nào bị cắt', async () => {
    const tokens = Array.from({ length: 120 }, (_, i) => tokenOf(i))
    rpc.mockImplementation(async (_name: string, args: object) => ({
      data: (args as { p_tokens: string[] }).p_tokens.map(summaryRow),
      error: null,
      status: 200,
    }))
    const result = await api.getLists(tokens)
    expect(rpc.mock.calls.map(([, args]) => (args as { p_tokens: string[] }).p_tokens.length)).toEqual([50, 50, 20])
    expect(result.map((item) => item.token)).toEqual(tokens)
  })

  it('một lô lỗi thì cả lượt lỗi, không trả kết quả thiếu', async () => {
    respond([summaryRow(tokenOf(0))])
    respondError({ message: 'TypeError: Failed to fetch', details: '', hint: '', code: '' }, 0)
    const tokens = Array.from({ length: 80 }, (_, i) => tokenOf(i))
    expect(await api.getLists(tokens).catch((e: unknown) => e)).toMatchObject({ kind: 'network' })
  })
})

describe('lỗi', () => {
  it('lỗi nghiệp vụ thành AppError có mã PL_*, status và chi tiết đã parse', async () => {
    respondError({ code: 'PT404', message: 'PL_LIST_NOT_FOUND', details: '', hint: null }, 404)
    const notFound = await api.getList(TOKEN).catch((e: unknown) => e)
    expect(notFound).toBeInstanceOf(AppError)
    expect(notFound).toMatchObject({ kind: 'app', code: 'PL_LIST_NOT_FOUND', status: 404 })

    const details = JSON.stringify({ entity: 'place', current_version: 4 })
    respondError({ code: 'PT409', message: 'PL_CONFLICT', details, hint: null }, 409)
    const conflict = await api
      .savePlace({ token: TOKEN, placeId: ID, input, expectedVersion: 1 })
      .catch((e: unknown) => e)
    expect(conflict).toMatchObject({ code: 'PL_CONFLICT', detail: { entity: 'place', current_version: 4 } })
  })

  it('rớt mạng (status 0 hoặc fetch ném lỗi) là lỗi NETWORK', async () => {
    respondError({ message: 'TypeError: Failed to fetch', details: '', hint: '', code: '' }, 0)
    expect(await api.getList(TOKEN).catch((e: unknown) => e)).toMatchObject({ kind: 'network', code: 'NETWORK' })
    rpc.mockRejectedValueOnce(new TypeError('Failed to fetch'))
    expect(await api.deleteList(TOKEN).catch((e: unknown) => e)).toMatchObject({ kind: 'network' })
  })

  it('tầng api không tự thử lại: một lần gọi là một request', async () => {
    respondError({ message: 'TypeError: Failed to fetch', details: '', hint: '', code: '' }, 0)
    await api.createList({ title: 'A', token: TOKEN }).catch(() => undefined)
    expect(rpc).toHaveBeenCalledTimes(1)
  })

  it('snapshot hỏng hoặc phiên bản lạ thành AppError, không để lọt dữ liệu sai', async () => {
    respond({ ...SNAPSHOT, v: 2 })
    expect(await api.getList(TOKEN).catch((e: unknown) => e)).toMatchObject({ kind: 'outdated' })
    respond(null)
    expect(await api.getList(TOKEN).catch((e: unknown) => e)).toMatchObject({ kind: 'unknown' })
  })
})
