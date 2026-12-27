import { PlayIcon } from 'lucide-react'
import type { CSSProperties, ReactNode } from 'react'
import '@/modules/english/motion.css'
import { SITUATIONS } from '@/modules/english/content/situations'
import { talkSlice } from '@/modules/english/data/talk'
import { TalkArt } from '@/modules/english/features/talk/components/TalkArt'
import { nextSituation } from '@/modules/english/features/talk/domain/talk'
import { talkPaths } from '@/modules/english/features/talk/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'
import { Section } from '@/shared/ui/Section'

/** Khối "Giao tiếp" trên trang chính của module. `children` nằm ngay dưới thẻ. */
export function TalkHomeCard({ children }: { children?: ReactNode }) {
  const done = useSlice(talkSlice)
  const next = nextSituation(SITUATIONS, done)
  const total = SITUATIONS.length
  const count = SITUATIONS.filter((situation) => Object.hasOwn(done, situation.id)).length

  return (
    <div className="en-rise" style={{ '--i': 1 } as CSSProperties}>
      <Section
        title="Giao tiếp"
        action={
          <AppLink href={talkPaths.list()} className="-my-2.5 inline-flex min-h-10 items-center">
            <span className="text-small font-medium text-primary">Tất cả bài</span>
          </AppLink>
        }
      >
        <div className="rounded-xl border border-border bg-card p-5 shadow-xs">
          <div className="flex items-center gap-4">
            <TalkArt situation={next ?? undefined} size="md" />
            <div className="min-w-0 flex-1">
              <h3 className="text-title font-semibold">Hội thoại</h3>
              {next ? (
                <>
                  <p className="tnum text-small text-muted-foreground">
                    {count}/{total} bài
                  </p>
                  <p className="text-small">Tiếp theo: {next.title}</p>
                </>
              ) : (
                <p className="tnum text-small text-muted-foreground">Bạn đã xong {total} bài</p>
              )}
            </div>
          </div>
          <Button size="lg" className="mt-4 w-full" asChild>
            {next ? (
              <AppLink href={talkPaths.lesson(next.id)}>
                <PlayIcon />
                Vào bài
              </AppLink>
            ) : (
              <AppLink href={talkPaths.list()}>Luyện lại hội thoại</AppLink>
            )}
          </Button>
        </div>
        {children}
      </Section>
    </div>
  )
}
