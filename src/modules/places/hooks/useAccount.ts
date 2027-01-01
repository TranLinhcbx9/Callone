/** Truy vấn và lệnh ghi theo tài khoản, và truy vấn hồ sơ công khai. */
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useSyncExternalStore } from 'react'
import { LIST_ID_PATTERN, type Visibility } from '@/modules/places/api/contract'
import { placesKeys } from '@/modules/places/api/keys'
import * as rpc from '@/modules/places/api/rpc'
import type { MyList, Profile, PublicProfile, PublicProfileSummary } from '@/modules/places/domain/types'
import { syncAccountLists } from '@/modules/places/hooks/account'
import { commitList } from '@/modules/places/hooks/cache'
import { placesStore } from '@/modules/places/storage'
import { useAuth } from '@/shared/hooks/useAuth'
import { getOwnerId } from '@/shared/lib/accountOwner'
import { AppError } from '@/shared/lib/errors'

/** null khi chưa đăng nhập hoặc còn đang xem phiên. */
export function useAccountId(): string | null {
  const auth = useAuth()
  return auth.status === 'signed-in' ? auth.account.id : null
}

export function useOwnedIds(): readonly string[] {
  return useSyncExternalStore(placesStore.subscribe, placesStore.getOwned, placesStore.getOwned)
}

/** Danh sách của tài khoản; mỗi câu trả lời được khớp luôn vào máy. */
export function useMyLists() {
  const accountId = useAccountId()
  return useQuery<MyList[], AppError>({
    queryKey: placesKeys.myLists(accountId ?? ''),
    queryFn: () => syncAccountLists({ api: rpc, store: placesStore, getOwnerId }, accountId ?? ''),
    enabled: accountId !== null,
  })
}

/** Hồ sơ của mình. pl_upsert_profile không đổi chế độ công khai nên dùng làm lệnh đọc được. */
export function useProfile() {
  const accountId = useAccountId()
  return useQuery<Profile, AppError>({
    queryKey: placesKeys.profile(accountId ?? ''),
    queryFn: () => rpc.upsertProfile(),
    enabled: accountId !== null,
  })
}

export function useSetVisibility() {
  const queryClient = useQueryClient()
  return useMutation<Profile, AppError, Visibility>({
    mutationFn: (visibility) => rpc.setVisibility(visibility),
    onSuccess: (profile) => {
      queryClient.setQueryData(placesKeys.profile(profile.userId), profile)
      // Hồ sơ vừa ẩn không được còn hiện từ cache.
      queryClient.removeQueries({ queryKey: placesKeys.public() })
    },
  })
}

export function useClaimList() {
  const queryClient = useQueryClient()
  return useMutation<void, AppError, { token: string; listId: string }>({
    mutationFn: async ({ token, listId }) => {
      const list = await rpc.claimList(token)
      placesStore.markOwned(listId)
      await commitList(queryClient, token, list)
    },
  })
}

export function usePublicProfiles() {
  return useQuery<PublicProfileSummary[], AppError>({
    queryKey: placesKeys.publicProfiles(),
    queryFn: () => rpc.publicProfiles(),
  })
}

/** Id sai dạng báo luôn không tìm thấy, không tốn một lượt gọi. */
export function usePublicProfile(userId: string) {
  return useQuery<PublicProfile, AppError>({
    queryKey: placesKeys.publicProfile(userId),
    queryFn: () => {
      if (!LIST_ID_PATTERN.test(userId)) {
        throw new AppError({ kind: 'app', code: 'PL_LIST_NOT_FOUND', status: 404, message: 'Id hồ sơ sai dạng' })
      }
      return rpc.publicProfile(userId)
    },
  })
}
