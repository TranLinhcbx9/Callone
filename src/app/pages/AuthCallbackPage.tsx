import { useLoaderData } from 'react-router'
import { AppLink } from '@/shared/ui/AppLink'
import { ErrorState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { Button } from '@/shared/ui/button'

/** Chỉ hiện khi đăng nhập không thành: thành công thì loader đã chuyển về trang cũ. */
export function AuthCallbackPage() {
  const result = useLoaderData<{ error: 'denied' | 'failed' }>()
  return (
    <PageBody>
      <ErrorState
        className="pt-24"
        title="Chưa đăng nhập được"
        description={
          result.error === 'denied'
            ? 'Bạn chưa đồng ý đăng nhập bằng Google.'
            : 'Google hoặc máy chủ không trả lời được. Về trang chủ rồi bấm đăng nhập lại.'
        }
        action={
          <Button asChild>
            <AppLink href="/">Về trang chủ</AppLink>
          </Button>
        }
      />
    </PageBody>
  )
}
