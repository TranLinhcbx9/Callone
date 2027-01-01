/**
 * Cấu hình cho các mutation của module, tách khỏi React để test được bằng MutationObserver.
 *
 * Quy tắc (hợp đồng mục 10):
 * - Chỉ tự thử lại khi rớt mạng, với đúng tham số cũ, và chỉ cho tạo danh sách, lưu quán, xóa quán, đổi link xem, đổi
 *   link sửa. Đổi tên, bật tắt thẻ và xóa danh sách không tự thử lại.
 * - Token mới và opId được ghi xuống máy trước khi gọi. Lần đang chờ chỉ bị bỏ khi server trả lời dứt khoát; rớt mạng
 *   hay lỗi lạ thì giữ để lần bấm sau dùng lại đúng nó.
 * - Các lần ghi vào cùng một danh sách xếp hàng, snapshot trả về được đặt thẳng vào cache.
 */
import { mutationOptions, type QueryClient } from '@tanstack/react-query'
import type * as rpc from '@/modules/places/api/rpc'
import { cleanText } from '@/modules/places/domain/text'
import type { PlaceList } from '@/modules/places/domain/types'
import { commitList, invalidateSummaries, refreshListIfStale, removeListQueries } from '@/modules/places/hooks/cache'
import { adoptEditToken, resumePendingCreate } from '@/modules/places/hooks/recovery'
import { enqueueWrite } from '@/modules/places/hooks/writeQueue'
import type { PlacesStore } from '@/modules/places/storage'
import { toAppError, type AppError } from '@/shared/lib/errors'
import { newId } from '@/shared/lib/id'
import { retryOnNetworkError, type RetryOptions } from '@/shared/lib/retry'
import { newSecretToken } from '@/shared/lib/token'

/** Tầng gọi API, truyền vào để test thay bằng bản giả. Thật là `import * as rpc`. */
export type PlacesApi = typeof rpc

export interface MutationDeps {
  queryClient: QueryClient
  api: PlacesApi
  store: PlacesStore
  retry?: RetryOptions
  /** Nguồn token mới và mã lần đổi link xem, để test cố định. */
  newToken?: () => string
  newOpId?: () => string
}

export interface CreateListVariables {
  title: string
  /**
   * Token đã chọn cho từng tên đã bấm "Tạo" mà chưa biết kết quả. Hộp tạo danh sách giữ, lâu bằng ô tên của nó: khôi
   * phục (recovery.ts) bỏ lần đang chờ trên máy ngay khi thấy danh sách đã tạo, mà hộp vẫn mở với đúng tên đó, nên
   * chỉ dựa vào bản ghi trên máy thì bấm lại sẽ tạo thêm một danh sách nữa.
   */
  attempts?: Map<string, string>
}

export interface CreateListResult {
  token: string
  list: PlaceList
}

export interface RotateEditResult {
  /** Token sửa mới. */
  token: string
  list: PlaceList
}

/** Đổi link xem: listId để nhớ lần đang chờ, expectedVersion là viewVersion đang thấy. */
export interface RotateViewVariables {
  token: string
  listId: string
  expectedVersion: number
}

export interface ListVariables {
  token: string
  listId: string
}

/**
 * Server đã trả lời bằng một lỗi nghiệp vụ PL_*: transaction đã hủy và gửi lại y nguyên cũng vô ích. Rớt mạng, lỗi 5xx,
 * JSON lạ hay phiên bản snapshot mới thì không biết server đã ghi hay chưa, phải giữ lần đang chờ.
 */
function isRejected(error: unknown): boolean {
  return toAppError(error).kind === 'app'
}

export function createMutationOptions({
  queryClient,
  api,
  store,
  retry,
  newToken = newSecretToken,
  newOpId = newId,
}: MutationDeps) {
  const safely = <T>(run: () => Promise<T>) => retryOnNetworkError(run, retry)
  const refreshIfStale = (error: unknown, variables: { token: string }) =>
    refreshListIfStale(queryClient, variables.token, error)

  /** Một lần ghi trả snapshot: chờ tới lượt, gọi server, đặt vào cache rồi mới nhả lượt cho lần sau. */
  const write = (token: string, call: () => Promise<PlaceList>): Promise<PlaceList> =>
    enqueueWrite(queryClient, token, async () => {
      const list = await call()
      await commitList(queryClient, token, list)
      return list
    })

  return {
    /**
     * Token chọn một lần và ghi xuống máy trước khi gọi. Bấm "Tạo" lại cùng tên sau khi lỗi mạng thì gửi lại đúng token
     * đó, server trả danh sách đã tạo thay vì tạo thêm.
     */
    createList: mutationOptions<CreateListResult, AppError, CreateListVariables>({
      mutationFn: async ({ title: typed, attempts }) => {
        const title = cleanText(typed)
        const previous = store.getPendingCreate()
        // Đổi tên mà còn lần tạo dở: hỏi trước xem nó đã thành chưa, kẻo token của danh sách đó bị ghi đè mất.
        if (previous && previous.title !== title) await resumePendingCreate({ api, store }, previous)
        const { token } = store.beginCreate({ title, token: attempts?.get(title) ?? newToken() })
        attempts?.set(title, token)
        try {
          const list = await write(token, () => safely(() => api.createList({ title, token })))
          store.rememberList({ listId: list.id, role: 'edit', token, title: list.title })
          store.markOwned(list.id)
          store.clearPendingCreate(token)
          attempts?.delete(title)
          return { token, list }
        } catch (error) {
          if (isRejected(error)) {
            store.clearPendingCreate(token)
            attempts?.delete(title)
          }
          throw error
        }
      },
      retry: false,
    }),

    /**
     * Gửi lại an toàn nhờ id quán do client sinh và server nhận ra nội dung đã ghi. Bản nháp của quán chỉ bị xóa khi
     * server xác nhận, nên lỗi thì chữ còn nguyên.
     */
    savePlace: mutationOptions<PlaceList, AppError, rpc.SavePlaceArgs>({
      mutationFn: (variables) => write(variables.token, () => safely(() => api.savePlace(variables))),
      onSuccess: (list, { placeId, input }) => {
        store.setLastCity(input.city)
        store.clearDraftsForPlace(list.id, placeId)
      },
      onError: refreshIfStale,
    }),

    deletePlace: mutationOptions<PlaceList, AppError, rpc.DeletePlaceArgs>({
      mutationFn: (variables) => write(variables.token, () => safely(() => api.deletePlace(variables))),
      onSuccess: (list, { placeId }) => store.clearDraftsForPlace(list.id, placeId),
      onError: refreshIfStale,
    }),

    setMapCard: mutationOptions<PlaceList, AppError, rpc.SetMapCardArgs>({
      mutationFn: (variables) => write(variables.token, () => api.setMapCard(variables)),
      onError: refreshIfStale,
    }),

    renameList: mutationOptions<PlaceList, AppError, rpc.RenameListArgs>({
      mutationFn: (variables) => write(variables.token, () => api.renameList(variables)),
      onSuccess: (list, { token }) => {
        store.rememberList({ listId: list.id, role: 'edit', token, title: list.title })
      },
      onError: refreshIfStale,
    }),

    /**
     * opId được ghi xuống máy trước khi gọi. Bấm lại khi chưa thấy phiên bản mới (mất phản hồi) dùng lại đúng opId, nên
     * link không bị đổi hai lần; bấm hai lần liền cũng vậy.
     */
    rotateView: mutationOptions<PlaceList, AppError, RotateViewVariables>({
      mutationFn: ({ token, listId, expectedVersion }) => {
        // Chọn trước khi xếp hàng, để lần bấm thứ hai thấy lần đang chờ của lần thứ nhất.
        const { opId } = store.beginViewRotation(listId, expectedVersion, newOpId())
        return write(token, async () => {
          try {
            const list = await safely(() => api.rotateView({ token, expectedVersion, opId }))
            store.clearPendingViewRotation(listId, opId)
            return list
          } catch (error) {
            if (isRejected(error)) store.clearPendingViewRotation(listId, opId)
            throw error
          }
        })
      },
      retry: false,
      onError: refreshIfStale,
    }),

    /**
     * Token sửa mới được ghi xuống máy trước khi gọi, và chỉ thay token đang giữ sau khi server xác nhận. Mất phản hồi
     * thì bấm lại gửi đúng cặp cũ, hoặc trang tự nhận link mới (xem recovery.ts).
     */
    rotateEdit: mutationOptions<RotateEditResult, AppError, ListVariables>({
      mutationFn: ({ token, listId }) => {
        const pending = store.beginEditRotation(listId, token, newToken())
        return enqueueWrite(queryClient, token, async () => {
          try {
            const list = await safely(() => api.rotateEdit({ token, newToken: pending.newToken }))
            await adoptEditToken({ queryClient, store }, listId, token, pending.newToken, list)
            return { token: pending.newToken, list }
          } catch (error) {
            if (isRejected(error)) store.clearPendingEditRotation(listId, pending.newToken)
            throw error
          }
        })
      },
      retry: false,
      onError: refreshIfStale,
    }),

    /** Không tự thử lại: gửi lại sau khi mất phản hồi sẽ báo PL_LIST_NOT_FOUND giả. */
    deleteList: mutationOptions<void, AppError, ListVariables>({
      mutationFn: ({ token }) => enqueueWrite(queryClient, token, () => api.deleteList(token)),
      retry: false,
      onSuccess: async (_data, { token, listId }) => {
        store.forgetList(listId)
        await removeListQueries(queryClient, token)
        invalidateSummaries(queryClient)
      },
      onError: refreshIfStale,
    }),
  }
}
