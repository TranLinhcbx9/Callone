/**
 * Hai hàm en_* giữ tiến độ của tài khoản (xem docs/contracts/english-api.md). File này kéo theo supabase-js,
 * chỉ được import từ data/accountHooks.ts là chunk nạp lười.
 * database.types.ts chưa có các hàm này nên kiểu tham số và kết quả khai ở đây.
 */
import { toAppError } from '@/shared/lib/errors'
import { supabase } from '@/shared/lib/supabase'

export interface RemoteEntry {
  data: unknown
  rev: number
}

export interface EnglishApi {
  /** Tài khoản của phiên đang có, null nếu chưa đăng nhập hoặc phiên hết hạn. */
  userId(): Promise<string | null>
  getState(): Promise<Readonly<Record<string, RemoteEntry>>>
  /** Trả rev mới. Lệch rev thì ném EN_CONFLICT. Gửi lại y hệt là an toàn. */
  saveState(key: string, data: unknown, expectedRev: number): Promise<number>
}

interface RpcResult {
  data: unknown
  error: unknown
  status: number
}

async function rpc<T>(name: string, args?: Record<string, unknown>): Promise<T> {
  // RPC luôn đi bằng POST. Ép kiểu vì tên hàm chưa có trong Database.
  const client = supabase as unknown as { rpc(fn: string, params?: Record<string, unknown>): PromiseLike<RpcResult> }
  const { data, error, status } = await client.rpc(name, args)
  if (error) throw toAppError(error, status)
  return data as T
}

export const englishApi: EnglishApi = {
  async userId() {
    const { data } = await supabase.auth.getSession()
    return data.session?.user.id ?? null
  },

  async getState() {
    const result = await rpc<{ keys: Record<string, RemoteEntry> }>('en_get_state')
    return result.keys
  },

  async saveState(key, data, expectedRev) {
    const result = await rpc<{ rev: number }>('en_save_state', { p_key: key, p_data: data, p_expected_rev: expectedRev })
    return result.rev
  },
}
