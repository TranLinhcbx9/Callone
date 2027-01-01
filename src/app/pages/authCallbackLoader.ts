import { replace, type LoaderFunctionArgs } from 'react-router'
import { readCallback } from '@/app/account/session'
import { completeSignIn } from '@/shared/lib/auth'

/** Đổi code trong loader để chỉ chạy đúng một lần (code dùng một lần), rồi thay URL bằng trang cũ. */
export async function authCallbackLoader({ request }: LoaderFunctionArgs) {
  const result = readCallback(request.url)
  if ('error' in result) return result
  try {
    return replace(await completeSignIn(result.code))
  } catch {
    return { error: 'failed' as const }
  }
}
