import { CheckIcon, PlayIcon } from 'lucide-react'
import { Fragment, useState, type CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { IconTile } from '@/modules/english/components/IconTile'
import { talkSlice } from '@/modules/english/data/talk'
import type { Mode } from '@/modules/english/domain/session'
import { GROUP_ICONS } from '@/modules/english/features/phrases/components/groupIcons'
import { PhraseArt } from '@/modules/english/features/phrases/components/PhraseArt'
import { PhraseGroupDialog } from '@/modules/english/features/phrases/components/PhraseGroupDialog'
import { PHRASE_GROUPS, SOURCES } from '@/modules/english/features/phrases/content/library'
import { phrasesSlice } from '@/modules/english/features/phrases/data/phrases'
import {
  DUE_LIMIT,
  EXTRA_NEW,
  learnedCount,
  orderedPhrases,
  phraseOverview,
  type PhraseOverview,
} from '@/modules/english/features/phrases/domain/phraseToday'
import { phrasesPaths } from '@/modules/english/features/phrases/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { useToday } from '@/modules/english/hooks/useToday'
import { englishPaths } from '@/modules/english/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Section } from '@/shared/ui/Section'

/** Thứ tự vào trang của một khối, xem en-rise trong motion.css. */
const order = (index: number) => ({ '--i': index }) as CSSProperties

export function PhrasesPage() {
  useDocumentTitle('Mẫu câu')
  const progress = useSlice(phrasesSlice)
  const talk = useSlice(talkSlice)
  const today = useToday()
  const { supported, speakingId, speak, stop, unlock } = useSpeech()
  const [groupId, setGroupId] = useState('core')
  const [open, setOpen] = useState(false)

  const summary = phraseOverview(orderedPhrases({ ...SOURCES, talk }), progress, today)
  const group = PHRASE_GROUPS.find((item) => item.id === groupId) ?? PHRASE_GROUPS[0]!

  return (
    <>
      <PageHeader title="Mẫu câu" backHref={englishPaths.home()} />
      <PageBody className="flex flex-col gap-6">
        <section className="en-rise rounded-xl border border-border bg-card p-5 shadow-xs" style={order(0)}>
          <TodayCard summary={summary} onStart={unlock} />
        </section>

        <div className="en-rise" style={order(1)}>
          <Section title="Các nhóm câu">
            <ListGroup aria-label="Các nhóm câu">
              {PHRASE_GROUPS.map((item) => {
                const learned = learnedCount(item.phrases, progress)
                return (
                  <ListRow
                    key={item.id}
                    leading={<IconTile icon={GROUP_ICONS[item.icon]} hue={item.hue} />}
                    title={item.title}
                    // Số bên phải đã nói đủ, vạch chỉ để nhìn. Chưa học câu nào thì chưa cần vạch.
                    subtitle={
                      learned > 0 && (
                        <span aria-hidden="true" className="mt-1.5 block h-1 overflow-hidden rounded-full bg-muted">
                          <span
                            className="block h-full rounded-full bg-positive"
                            style={{ width: `${(learned / item.phrases.length) * 100}%` }}
                          />
                        </span>
                      )
                    }
                    trailing={
                      <span className="tnum inline-flex items-center gap-1">
                        {learned === item.phrases.length && <CheckIcon className="size-4 text-positive" aria-hidden="true" />}
                        {learned}/{item.phrases.length}
                      </span>
                    }
                    onClick={() => {
                      setGroupId(item.id)
                      setOpen(true)
                    }}
                    chevron
                  />
                )
              })}
            </ListGroup>
          </Section>
        </div>
      </PageBody>

      <PhraseGroupDialog
        group={group}
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) stop()
        }}
        speakingId={speakingId}
        onSpeak={supported ? (en) => speak(en) : undefined}
      />
    </>
  )
}

/** Thẻ hôm nay: còn việc thì một nút ôn, hết việc thì báo ngày mai và cho học thêm nếu muốn. */
function TodayCard({ summary, onStart }: { summary: PhraseOverview; onStart: () => void }) {
  const { due, fresh, left, learned, dueTomorrow } = summary
  const link = (mode: Mode) => ({ href: phrasesPaths.review(mode), onClick: onStart })

  if (due + fresh > 0) {
    const counts = [due > 0 && `${due} câu cần ôn`, fresh > 0 && `${fresh} câu mới`].filter((text) => text !== false)
    return (
      <>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <h2 className="text-small font-medium text-muted-foreground">Hôm nay</h2>
            <p className="tnum mt-1 text-title font-semibold">
              {/* Màn hẹp thì xuống dòng giữa hai cụm, không tách số khỏi chữ. */}
              {counts.map((text, index) => (
                <Fragment key={text}>
                  {index > 0 && ' '}
                  <span className="whitespace-nowrap">
                    {text}
                    {index < counts.length - 1 && ','}
                  </span>
                </Fragment>
              ))}
            </p>
            {due > DUE_LIMIT && (
              <p className="mt-1 text-small text-muted-foreground">Mỗi lượt ôn tối đa {DUE_LIMIT} câu.</p>
            )}
          </div>
          <PhraseArt className="h-20 w-24 shrink-0" />
        </div>
        <Button size="lg" className="mt-4 w-full" asChild>
          <AppLink {...link('today')}>
            <PlayIcon />
            Ôn mẫu câu
          </AppLink>
        </Button>
      </>
    )
  }

  const tomorrow =
    dueTomorrow > 0
      ? `Ngày mai ôn ${dueTomorrow} câu.`
      : left > 0
        ? 'Ngày mai lại có câu mới.'
        : 'Bạn đã học hết mẫu câu.'

  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-positive-soft text-positive">
        <CheckIcon className="size-5" aria-hidden="true" />
      </div>
      <h2 className="text-title font-semibold">Xong mẫu câu hôm nay</h2>
      <p className="text-small text-muted-foreground">{tomorrow}</p>
      <div className="mt-3 flex flex-col items-center gap-2">
        {left > 0 && (
          <Button variant="soft" asChild>
            <AppLink {...link('more')}>Học thêm {EXTRA_NEW} câu</AppLink>
          </Button>
        )}
        {learned > 0 && (
          <Button variant="outline" asChild>
            <AppLink {...link('practice')}>Luyện lại</AppLink>
          </Button>
        )}
      </div>
    </div>
  )
}
