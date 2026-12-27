import { SearchXIcon } from 'lucide-react'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { speakPaths } from '@/modules/english/features/speak/paths'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

export function UnknownLesson() {
  return (
    <>
      <PageHeader title="Luyện nói" backHref={speakPaths.list()} />
      <PageBody>
        <EmptyState
          icon={<SearchXIcon />}
          title="Không tìm thấy bài này"
          action={
            <ExitLink href={speakPaths.list()} variant="outline">
              Về danh sách
            </ExitLink>
          }
        />
      </PageBody>
    </>
  )
}
