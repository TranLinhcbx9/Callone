/**
 * Một mutation cho mỗi hàm ghi của server. Ghi thành công thì cache của danh sách được cập nhật bằng snapshot trả về,
 * giao diện thấy dữ liệu mới ngay. Quy tắc thử lại và ghi nhớ nằm ở mutationOptions.ts.
 */
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import * as rpc from '@/modules/places/api/rpc'
import { createMutationOptions } from '@/modules/places/hooks/mutationOptions'
import { placesStore } from '@/modules/places/storage'

function useMutationOptions() {
  const queryClient = useQueryClient()
  return useMemo(() => createMutationOptions({ queryClient, api: rpc, store: placesStore }), [queryClient])
}

export const useCreateList = () => useMutation(useMutationOptions().createList)
export const useSavePlace = () => useMutation(useMutationOptions().savePlace)
export const useDeletePlace = () => useMutation(useMutationOptions().deletePlace)
export const useSetMapCard = () => useMutation(useMutationOptions().setMapCard)
export const useRenameList = () => useMutation(useMutationOptions().renameList)
export const useRotateView = () => useMutation(useMutationOptions().rotateView)
export const useRotateEdit = () => useMutation(useMutationOptions().rotateEdit)
export const useDeleteList = () => useMutation(useMutationOptions().deleteList)
