import { VolumeXIcon } from 'lucide-react'
import { useEffect } from 'react'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { IconTile } from '@/modules/english/components/IconTile'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import { SCENE_ICONS } from '@/modules/english/features/dictation/components/sceneIcons'
import { SpeakerAvatar } from '@/modules/english/features/dictation/components/SpeakerAvatar'
import { SCENE_LEVELS, SCENES } from '@/modules/english/features/dictation/content'
import { dictationSlice, saveDraft } from '@/modules/english/features/dictation/data/dictation'
import { fits } from '@/modules/english/features/dictation/domain/draft'
import { dictationPaths } from '@/modules/english/features/dictation/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { englishPaths } from '@/modules/english/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { EmptyState } from '@/shared/ui/EmptyState'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

const TITLE = 'Nghe chép'

export function DictationListPage() {
  useDocumentTitle(TITLE)
  const { supported } = useSpeech()
  const { drafts, done } = useSlice(dictationSlice)

  // Cảnh đã đổi lời thoại (rev khác) thì nháp cũ không dùng được nữa.
  useEffect(() => {
    const saved = dictationSlice.get().drafts
    for (const scene of SCENES) {
      const draft = saved[scene.id]
      if (draft && !fits(draft, scene.rev, scene.lines.length)) saveDraft(scene.id, null)
    }
  }, [])

  return (
    <>
      <PageHeader title={TITLE} backHref={englishPaths.home()} />
      <PageBody className="flex flex-col gap-5">
        {!supported ? (
          <EmptyState
            icon={<VolumeXIcon />}
            title="Máy này không đọc được tiếng Anh"
            description="Nghe chép cần giọng đọc của máy. Bạn thử mở bằng trình duyệt khác."
            action={<ExitLink href={englishPaths.home()}>Về trang chính</ExitLink>}
          />
        ) : (
          <>
            <div className="flex items-center gap-3">
              <p className="flex-1 text-body text-muted-foreground">Nghe cả cảnh rồi chép lại. Cảnh tự soạn, kiểu phim.</p>
              <div className="flex items-center gap-1">
                <SpeakerAvatar who="f" size="md" />
                <SpeakerAvatar who="m" size="md" />
              </div>
            </div>
            {SCENE_LEVELS.map(({ level, title }) => {
              const scenes = SCENES.filter((scene) => scene.level === level)
              if (scenes.length === 0) return null
              return (
                <section key={level} className="flex flex-col gap-2">
                  <h2 className="text-small font-medium text-muted-foreground">{title}</h2>
                  <ListGroup>
                    {scenes.map((scene) => {
                      const result = done[scene.id]
                      return (
                        <ListRow
                          key={scene.id}
                          href={dictationPaths.scene(scene.id)}
                          leading={<IconTile icon={SCENE_ICONS[scene.icon]} hue={scene.hue} />}
                          title={scene.title}
                          subtitle={drafts[scene.id] ? 'Đang dở' : `${scene.lines.length} câu`}
                          trailing={
                            result && (
                              <ProgressRing value={result.best} max={100} size={44}>
                                <span className="tnum text-caption">{result.best}%</span>
                              </ProgressRing>
                            )
                          }
                          chevron
                        />
                      )
                    })}
                  </ListGroup>
                </section>
              )
            })}
          </>
        )}
      </PageBody>
    </>
  )
}
