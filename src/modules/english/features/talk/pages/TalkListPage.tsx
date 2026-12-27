import { SITUATION_GROUPS, SITUATIONS } from '@/modules/english/content/situations'
import { talkSlice } from '@/modules/english/data/talk'
import { LessonPath } from '@/modules/english/features/talk/components/LessonPath'
import { nextSituation } from '@/modules/english/features/talk/domain/talk'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { englishPaths } from '@/modules/english/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

export function TalkListPage() {
  useDocumentTitle('Hội thoại')
  const done = useSlice(talkSlice)
  const next = nextSituation(SITUATIONS, done)
  const count = SITUATIONS.filter((situation) => Object.hasOwn(done, situation.id)).length
  const groups = SITUATION_GROUPS.map((group) => ({
    ...group,
    items: SITUATIONS.filter((situation) => situation.group === group.id).map((situation) => ({
      situation,
      result: done[situation.id],
      next: situation === next,
    })),
  })).filter((group) => group.items.length > 0)

  return (
    <>
      <PageHeader
        title="Hội thoại"
        backHref={englishPaths.home()}
        actions={
          <span className="tnum pr-2 text-small text-muted-foreground">
            {count}/{SITUATIONS.length}
          </span>
        }
      />
      <PageBody className="flex flex-col gap-5">
        <LessonPath groups={groups} />
      </PageBody>
    </>
  )
}
