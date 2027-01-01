/**
 * Cho trang module: hỏi server về lần tạo danh sách và các lần đổi link sửa còn dở, để danh sách vừa tạo không bị sót
 * và danh sách vừa đổi link không bị xếp nhầm vào "không còn mở được". Chỉ đọc (xem recovery.ts).
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { placesKeys } from '@/modules/places/api/keys'
import * as rpc from '@/modules/places/api/rpc'
import { resumePendingCreate, resumePendingEditRotation } from '@/modules/places/hooks/recovery'
import { placesStore } from '@/modules/places/storage'

/** Các thao tác đang chờ dạng chuỗi so sánh được, rỗng là không có gì để hỏi. */
function pendingSignature(): string {
  const rotations = placesStore
    .getSavedLists()
    .flatMap((list) => placesStore.getPendingEditRotation(list.listId)?.newToken ?? [])
  return [placesStore.getPendingCreate()?.token ?? '', ...rotations].filter(Boolean).sort().join(',')
}

export function usePendingRecovery() {
  const queryClient = useQueryClient()
  const signature = useSyncExternalStore(placesStore.subscribe, pendingSignature, pendingSignature)

  const query = useQuery({
    queryKey: placesKeys.recovery('home', signature),
    queryFn: async () => {
      const deps = { queryClient, api: rpc, store: placesStore }
      // Không tự đánh dấu là của tài khoản (lần tạo dở có thể từ bản chưa có đăng nhập): hỏi lại pl_my_lists.
      if (await resumePendingCreate(deps)) void queryClient.invalidateQueries({ queryKey: placesKeys.myListsAll() })
      for (const { listId } of placesStore.getSavedLists()) await resumePendingEditRotation(deps, listId)
      return true
    },
    enabled: signature !== '',
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    refetchOnReconnect: 'always',
  })

  // Không hỏi được (mất mạng) thì các thao tác vẫn được giữ, có mạng lại query tự hỏi lại.
  return {
    /** Còn đang hỏi: chưa nên kết luận danh sách nào không còn mở được. */
    checking: signature !== '' && (query.isPending || query.isFetching),
  }
}
