import { CheckIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { IconTile } from '@/modules/english/components/IconTile'
import type { Situation, SituationGroup } from '@/modules/english/content/types'
import type { TalkResult } from '@/modules/english/data/talk'
import { SITUATION_ICONS } from '@/modules/english/features/talk/components/situationIcons'
import { talkPaths } from '@/modules/english/features/talk/paths'
import { cn } from '@/shared/lib/utils'
import { AppLink } from '@/shared/ui/AppLink'
import { Section } from '@/shared/ui/Section'

export interface LessonPathProps {
  groups: readonly {
    id: SituationGroup
    title: string
    items: readonly { situation: Situation; result?: TalkResult; next: boolean }[]
  }[]
}

/** Đường các bài theo nhóm. Không bài nào bị khóa, vạch nối tô dần theo bài đã xong. */
export function LessonPath({ groups }: LessonPathProps) {
  return groups.map((group, groupIndex) => (
    <div key={group.id} className="en-rise" style={{ '--i': groupIndex } as CSSProperties}>
      <Section title={group.title}>
        <ol>
          {group.items.map(({ situation, result, next }, index) => (
            <li key={situation.id} className="relative">
              {index < group.items.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'pointer-events-none absolute top-[3.375rem] -bottom-2.5 left-[2.125rem] -translate-x-1/2 border-l-2',
                    result ? 'border-positive/60' : 'border-dotted border-border',
                  )}
                />
              )}
              <AppLink
                href={talkPaths.lesson(situation.id)}
                className="flex min-h-14 items-start gap-3 rounded-xl px-3 py-2.5 outline-none transition-colors duration-150 hover:bg-accent focus-visible:ring-3 focus-visible:ring-ring/30"
              >
                <span className={cn('relative inline-flex shrink-0 rounded-xl', next && 'en-pulse')}>
                  <IconTile icon={SITUATION_ICONS[situation.icon]} hue={situation.hue} />
                  {result && (
                    <span
                      aria-hidden="true"
                      className="absolute -right-1.5 -bottom-1.5 flex size-5 items-center justify-center rounded-full border-2 border-background bg-positive-soft text-positive"
                    >
                      <CheckIcon className="size-3" strokeWidth={3} />
                    </span>
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-body font-medium">{situation.title}</span>
                  <span className="block text-small text-muted-foreground">{situation.goal}</span>
                  {result && (
                    <span className="tnum block text-small text-positive">
                      Đã xong, đúng ngay {Math.min(result.best, result.total)}/{result.total}
                    </span>
                  )}
                  {next && (
                    <span className="block">
                      <span className="text-small font-medium text-primary">Nên học tiếp</span>
                    </span>
                  )}
                </span>
              </AppLink>
            </li>
          ))}
        </ol>
      </Section>
    </div>
  ))
}
