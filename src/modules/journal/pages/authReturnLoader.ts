import { replace } from 'react-router'
import { completeGoogleRedirect } from '@/modules/journal/api/google'

/** Trang gốc của module cũng là nơi Google chuyển về sau khi đăng nhập. */
export function authReturnLoader() {
  const returnTo = completeGoogleRedirect()
  return returnTo === null ? null : replace(returnTo)
}
