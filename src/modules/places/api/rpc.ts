/**
 * Gọi 16 hàm RPC pl_* của Supabase, mỗi hàm một function có kiểu.
 *
 * - Luôn gọi bằng POST (mặc định của supabase.rpc), không dùng { get: true } để token không nằm trong URL.
 * - Lỗi luôn ném AppError qua toAppError (PL_* cho lỗi nghiệp vụ, NETWORK cho rớt mạng).
 * - Mọi hàm ghi trả về danh sách mới nhất, hook dùng luôn để cập nhật cache, không cần gọi lại.
 * - Tầng này không tự thử lại và không tự sinh token: token mới và opId do người gọi chọn, ghi xuống máy rồi mới gọi
 *   (hợp đồng mục 10, xem hooks/mutationOptions.ts).
 * Tham số được gán vào biến có kiểu Database['public']['Functions'][...]['Args'], nên khi sinh lại database.types.ts
 * mà chữ ký hàm lệch, tsc báo lỗi ngay ở đây.
 */
import { PL_LIMITS, type AccountFunctions, type Visibility } from '@/modules/places/api/contract'
import {
  parseListSummaries,
  parseMyLists,
  parsePlaceList,
  parseProfile,
  parsePublicProfile,
  parsePublicProfiles,
  toPlaceData,
} from '@/modules/places/api/mappers'
import type {
  ListSummary,
  MyList,
  PlaceInput,
  PlaceList,
  Profile,
  PublicProfile,
  PublicProfileSummary,
} from '@/modules/places/domain/types'
import { toAppError } from '@/shared/lib/errors'
import { supabase } from '@/shared/lib/supabase'
import type { Database } from '@/shared/types/database.types'

type Functions = Database['public']['Functions'] & AccountFunctions

interface RpcResponse {
  data: unknown
  error: unknown
  status: number
}

interface LooseRpcClient {
  rpc(fn: string, args: object): PromiseLike<RpcResponse>
}

/** Gọi một hàm RPC và trả về dữ liệu thô, hoặc ném AppError. */
async function call<Name extends keyof Functions>(name: Name, args: Functions[Name]['Args']): Promise<unknown> {
  let response: RpcResponse
  try {
    response = await (supabase as unknown as LooseRpcClient).rpc(name, args as object)
  } catch (error) {
    throw toAppError(error)
  }
  if (response.error) throw toAppError(response.error, response.status)
  return response.data
}

async function callForList<Name extends keyof Functions>(
  name: Name,
  args: Functions[Name]['Args'],
): Promise<PlaceList> {
  return parsePlaceList(await call(name, args))
}

export interface CreateListArgs {
  title: string
  token: string
}

export interface SavePlaceArgs {
  token: string
  placeId: string
  input: PlaceInput
  /** null là tạo mới; có giá trị là sửa đúng phiên bản đó. */
  expectedVersion: number | null
}

export interface DeletePlaceArgs {
  token: string
  placeId: string
}

export interface SetMapCardArgs {
  token: string
  placeId: string
  ok: boolean
  expectedVersion: number
}

export interface RenameListArgs {
  token: string
  title: string
}

export interface RotateViewArgs {
  token: string
  /** viewVersion đang thấy, để máy cũ không đổi đè lên lần đổi mới hơn. */
  expectedVersion: number
  /** Mã của lần đổi: gửi lại cùng mã thì server không đổi thêm. */
  opId: string
}

export interface RotateEditArgs {
  token: string
  newToken: string
}

/** Gửi lại đúng token đã tạo thì server trả danh sách đó thay vì tạo thêm, và không tính vào giới hạn tốc độ. */
export async function createList({ title, token }: CreateListArgs): Promise<PlaceList> {
  const args: Functions['pl_create_list']['Args'] = { p_title: title.trim(), p_token: token }
  return callForList('pl_create_list', args)
}

/** Token sửa hoặc token xem; quyền xem chỉ thấy quán đã ăn và không ẩn. */
export async function getList(token: string): Promise<PlaceList> {
  return callForList('pl_get_list', { p_token: token })
}

/**
 * Tóm tắt các danh sách của những token đã lưu, giữ thứ tự token. Token không dùng được bị server bỏ qua. Server nhận
 * tối đa 50 token mỗi lần nên danh sách dài hơn được chia lô gọi song song; một lô lỗi thì cả lượt lỗi, để không ai
 * tưởng nhầm các danh sách của lô đó đã bị xóa.
 */
export async function getLists(tokens: readonly string[]): Promise<ListSummary[]> {
  const unique = [...new Set(tokens)]
  const batches: string[][] = []
  for (let start = 0; start < unique.length; start += PL_LIMITS.tokensPerLookup) {
    batches.push(unique.slice(start, start + PL_LIMITS.tokensPerLookup))
  }
  const results = await Promise.all(
    batches.map(async (batch) => {
      const args: Functions['pl_get_lists']['Args'] = { p_tokens: batch }
      return parseListSummaries(await call('pl_get_lists', args))
    }),
  )
  return results.flat()
}

/**
 * Tạo mới khi expectedVersion là null, sửa khi có giá trị. Gửi lại đúng tham số là an toàn: server nhận ra nội dung đã
 * ghi và trả snapshot, không tạo trùng.
 */
export async function savePlace({ token, placeId, input, expectedVersion }: SavePlaceArgs): Promise<PlaceList> {
  const args: Functions['pl_save_place']['Args'] = {
    p_token: token,
    p_place_id: placeId,
    p_data: toPlaceData(input),
    ...(expectedVersion !== null ? { p_expected_version: expectedVersion } : {}),
  }
  return callForList('pl_save_place', args)
}

export async function deletePlace({ token, placeId }: DeletePlaceArgs): Promise<PlaceList> {
  const args: Functions['pl_delete_place']['Args'] = { p_token: token, p_place_id: placeId }
  return callForList('pl_delete_place', args)
}

/** Bật (chủ xác nhận đúng quán) hoặc tắt thẻ Google Maps. Không làm tăng phiên bản của quán. */
export async function setMapCard({ token, placeId, ok, expectedVersion }: SetMapCardArgs): Promise<PlaceList> {
  const args: Functions['pl_set_map_card']['Args'] = {
    p_token: token,
    p_place_id: placeId,
    p_ok: ok,
    p_expected_version: expectedVersion,
  }
  return callForList('pl_set_map_card', args)
}

export async function renameList({ token, title }: RenameListArgs): Promise<PlaceList> {
  const args: Functions['pl_rename_list']['Args'] = { p_token: token, p_title: title.trim() }
  return callForList('pl_rename_list', args)
}

/** Link xem cũ hết dùng; snapshot trả về mang viewToken mới. */
export async function rotateView({ token, expectedVersion, opId }: RotateViewArgs): Promise<PlaceList> {
  const args: Functions['pl_rotate_view']['Args'] = {
    p_token: token,
    p_expected_version: expectedVersion,
    p_op_id: opId,
  }
  return callForList('pl_rotate_view', args)
}

/**
 * Đổi cả hai link: token sửa thành newToken, token xem tính lại. Gửi lại đúng cặp (token, newToken) sau khi mất phản
 * hồi vẫn thành công.
 */
export async function rotateEdit({ token, newToken }: RotateEditArgs): Promise<PlaceList> {
  const args: Functions['pl_rotate_edit']['Args'] = { p_token: token, p_new_token: newToken }
  return callForList('pl_rotate_edit', args)
}

export async function deleteList(token: string): Promise<void> {
  await call('pl_delete_list', { p_token: token })
}

/** Tạo hoặc cập nhật tên, ảnh theo tài khoản Google; không đổi chế độ công khai. */
export async function upsertProfile(): Promise<Profile> {
  return parseProfile(await call('pl_upsert_profile', {}))
}

export async function setVisibility(visibility: Visibility): Promise<Profile> {
  return parseProfile(await call('pl_set_visibility', { p_visibility: visibility }))
}

/** Nhận danh sách cũ vào tài khoản, cần token sửa. Gửi lại an toàn. */
export async function claimList(token: string): Promise<PlaceList> {
  return callForList('pl_claim_list', { p_token: token })
}

export async function myLists(): Promise<MyList[]> {
  return parseMyLists(await call('pl_my_lists', {}))
}

export async function publicProfiles(): Promise<PublicProfileSummary[]> {
  return parsePublicProfiles(await call('pl_public_profiles', {}))
}

export async function publicProfile(userId: string): Promise<PublicProfile> {
  return parsePublicProfile(await call('pl_public_profile', { p_user_id: userId }))
}
