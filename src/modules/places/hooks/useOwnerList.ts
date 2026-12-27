/**
 * Danh sách cho các trang của chủ (/places/m/<id>): token lấy từ máy, không từ URL. Nếu token báo không tìm thấy mà
 * đang có lần đổi link sửa chưa được xác nhận, hỏi server và tự chuyển sang link mới (xem recovery.ts).
 */
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { placesKeys } from '@/modules/places/api/keys'
import * as rpc from '@/modules/places/api/rpc'
import { resumePendingEditRotation } from '@/modules/places/hooks/recovery'
import { useList } from '@/modules/places/hooks/useList'
import { useEditToken } from '@/modules/places/hooks/useLocalState'
import { placesStore } from '@/modules/places/storage'

/** 'checking': đang hỏi server. 'unreachable': không hỏi được (mất mạng), bấm thử lại hoặc chờ có mạng. */
export type RecoveryStatus = 'idle' | 'checking' | 'unreachable'

export function useOwnerList(listId: string | undefined) {
  const queryClient = useQueryClient()
  const token = useEditToken(listId)
  const query = useList(token ?? undefined)
  const getPending = () => (listId ? placesStore.getPendingEditRotation(listId) : null)
  const pending = useSyncExternalStore(placesStore.subscribe, getPending, getPending)

  const needed = pending !== null && query.error?.code === 'PL_LIST_NOT_FOUND'
  const recovery = useQuery({
    queryKey: placesKeys.recovery(listId ?? '', pending?.newToken ?? ''),
    queryFn: () => resumePendingEditRotation({ queryClient, api: rpc, store: placesStore }, listId ?? ''),
    enabled: needed,
    retry: false,
    staleTime: Infinity,
    gcTime: 0,
    // App đặt networkMode 'always', khi đó mặc định không tự hỏi lại lúc có mạng.
    refetchOnReconnect: 'always',
  })

  let status: RecoveryStatus = 'idle'
  // isPending tính cả khung hình đầu (chưa kịp hỏi), để trang không nháy màn hình "không tìm thấy".
  if (needed && (recovery.isPending || recovery.isFetching)) status = 'checking'
  else if (needed && recovery.isError) status = 'unreachable'

  return {
    /** null: máy này không giữ link sửa, query không chạy. */
    token,
    query,
    recovery: status,
    retryRecovery: () => void recovery.refetch(),
  }
}
