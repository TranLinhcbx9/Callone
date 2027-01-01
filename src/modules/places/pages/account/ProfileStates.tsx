import { UserRoundXIcon } from 'lucide-react'
import { placesPaths } from '@/modules/places/paths'
import { SharedLoadFailed } from '@/modules/places/pages/shared-link/SharedStates'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import type { AppError } from '@/shared/lib/errors'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Button } from '@/shared/ui/button'

function ProfileNotFound() {
  useDocumentTitle('Quán ăn')
  return (
    <>
      <PageHeader title="Quán ăn" backHref={placesPaths.home()} />
      <EmptyState
        className="pt-16"
        icon={<UserRoundXIcon />}
        title="Không xem được hồ sơ"
        description="Hồ sơ này không có, hoặc chủ đã chuyển sang riêng tư."
        action={
          <Button variant="outline" asChild>
            <AppLink href={placesPaths.home()}>Về trang Quán ăn</AppLink>
          </Button>
        }
      />
    </>
  )
}

export function ProfileError({ error, onRetry }: { error: AppError; onRetry: () => void }) {
  if (error.code === 'PL_LIST_NOT_FOUND') return <ProfileNotFound />
  return <SharedLoadFailed error={error} onRetry={onRetry} />
}
