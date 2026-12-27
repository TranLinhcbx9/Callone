import { CheckIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { IconTile } from '@/modules/english/components/IconTile'
import { SITUATION_ICONS } from '@/modules/english/components/situationIcons'
import { SITUATION_GROUPS, SITUATIONS } from '@/modules/english/content/situations'
import { speakSlice } from '@/modules/english/features/speak/data/speak'
import { speakPaths } from '@/modules/english/features/speak/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { englishPaths } from '@/modules/english/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Section } from '@/shared/ui/Section'

export function SpeakListPage() {
  useDocumentTitle('Luyện nói')
  const { done } = useSlice(speakSlice)
  const count = SITUATIONS.filter((situation) => Object.hasOwn(done, situation.id)).length

  return (
    <>
      <PageHeader
        title="Luyện nói"
        backHref={englishPaths.home()}
        actions={
          <span className="tnum pr-2 text-small text-muted-foreground">
            {count}/{SITUATIONS.length}
          </span>
        }
      />
      <PageBody className="flex flex-col gap-5">
        <p className="px-1 text-small text-muted-foreground">Nói chuyện với máy rồi nghe lại giọng mình.</p>
        {SITUATION_GROUPS.map((group, index) => (
          <div key={group.id} className="en-rise" style={{ '--i': index } as CSSProperties}>
            <Section title={group.title}>
              <ListGroup>
                {SITUATIONS.filter((situation) => situation.group === group.id).map((situation) => (
                  <ListRow
                    key={situation.id}
                    href={speakPaths.talk(situation.id)}
                    leading={<IconTile icon={SITUATION_ICONS[situation.icon]} hue={situation.hue} />}
                    title={situation.title}
                    subtitle={situation.goal}
                    trailing={
                      Object.hasOwn(done, situation.id) && (
                        <span className="flex size-6 items-center justify-center rounded-full bg-positive-soft text-positive">
                          <CheckIcon className="size-3.5" strokeWidth={3} aria-hidden="true" />
                          <span className="sr-only">Đã xong</span>
                        </span>
                      )
                    }
                    chevron
                  />
                ))}
              </ListGroup>
            </Section>
          </div>
        ))}
      </PageBody>
    </>
  )
}
