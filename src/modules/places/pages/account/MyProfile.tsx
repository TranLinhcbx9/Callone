import { toast } from 'sonner'
import { getPlacesErrorMessage } from '@/modules/places/api/errors'
import { VisibilitySwitch } from '@/modules/places/components/VisibilitySwitch'
import { useProfile, useSetVisibility } from '@/modules/places/hooks/useAccount'

/** Công tắc công khai của người đang đăng nhập. Chưa tải được hồ sơ thì chưa hiện, để không đoán sai chế độ. */
export function MyProfile() {
  const profile = useProfile()
  const setVisibility = useSetVisibility()
  if (!profile.data) return null
  const shown = setVisibility.isPending ? setVisibility.variables : profile.data.visibility

  return (
    <VisibilitySwitch
      checked={shown === 'public'}
      disabled={setVisibility.isPending}
      onChange={(checked) =>
        setVisibility.mutate(checked ? 'public' : 'private', {
          onError: (error) => toast.error(getPlacesErrorMessage(error)),
        })
      }
    />
  )
}
