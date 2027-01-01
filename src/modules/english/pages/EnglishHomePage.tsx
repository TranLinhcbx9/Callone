import { BookOpenIcon, CheckIcon, PlayIcon, PlusIcon, SettingsIcon } from 'lucide-react'
import { useState, type CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { SettingsDialog } from '@/modules/english/components/SettingsDialog'
import { SignInInvite } from '@/modules/english/components/SignInInvite'
import { WeekStrip } from '@/modules/english/components/WeekStrip'
import { BANK, TOPICS } from '@/modules/english/domain/bank'
import { EXTRA_NEW } from '@/modules/english/domain/session'
import { currentStreak, longestStreak } from '@/modules/english/domain/streak'
import { freshWords, overview, type Overview } from '@/modules/english/domain/today'
import { OWN_TOPIC_ID } from '@/modules/english/domain/types'
import { weekOf } from '@/modules/english/domain/week'
import { DictationHomeRow } from '@/modules/english/features/dictation/HomeEntry'
import { ListenHomeRow } from '@/modules/english/features/listen/HomeEntry'
import { PhrasesHomeRow } from '@/modules/english/features/phrases/HomeEntry'
import { QuickHomeRow } from '@/modules/english/features/quick/HomeEntry'
import { SpeakHomeRow } from '@/modules/english/features/speak/HomeEntry'
import { TalkHomeCard } from '@/modules/english/features/talk/HomeEntry'
import { useAllWords, useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useOwned } from '@/modules/english/hooks/useOwned'
import { useToday } from '@/modules/english/hooks/useToday'
import { englishPaths } from '@/modules/english/paths'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Section } from '@/shared/ui/Section'

/** Thứ tự vào trang của một khối, xem en-rise trong motion.css. */
const order = (index: number) => ({ '--i': index }) as CSSProperties

export function EnglishHomePage() {
  useDocumentTitle('Học tiếng Anh')
  const today = useToday()
  const { progress, words: own, settings, days } = useEnglishState()
  const words = useAllWords(own)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const owned = useOwned()

  const summary = overview(words, progress, settings, today)
  const streak = currentStreak(days, today)
  const hasNewLeft = freshWords(words, progress, settings).length > 0
  // Không nhìn vào days: ngày học tính mọi loại bài, có ngày học chưa chắc đã học từ nào.
  const started = Object.keys(progress).length > 0
  const hasWork = summary.due + summary.fresh > 0

  return (
    <>
      <PageHeader
        title="Học tiếng Anh"
        backHref="/"
        actions={
          <Button variant="ghost" size="icon-lg" aria-label="Cài đặt học" onClick={() => setSettingsOpen(true)}>
            <SettingsIcon />
          </Button>
        }
      />
      <PageBody className="flex flex-col gap-6">
        {/* Ngoài thẻ từ vựng, vì dải tuần tính mọi loại bài. */}
        <WeekStrip week={weekOf(today, days)} />

        {!owned && <SignInInvite />}

        <TalkHomeCard>
          <ListGroup>
            <SpeakHomeRow />
            <PhrasesHomeRow />
            <ListenHomeRow />
            <DictationHomeRow />
            <QuickHomeRow />
          </ListGroup>
        </TalkHomeCard>

        <section className="en-rise rounded-xl border border-border bg-card p-5 shadow-xs" style={order(2)}>
          {hasWork ? (
            <>
              <h2 className="text-small font-medium text-muted-foreground">Từ vựng hôm nay</h2>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <Stat value={summary.due} label="từ cần ôn" />
                <Stat value={summary.fresh} label="từ mới" />
              </div>
              <p className="mt-4 text-small text-muted-foreground">
                {streak > 0
                  ? `${streak} ngày liền`
                  : 'Mỗi ngày ôn những từ sắp quên và học vài từ mới, khoảng 5 đến 10 phút.'}
              </p>
              <Button variant="soft" size="lg" className="mt-4 w-full" asChild>
                <AppLink href={englishPaths.learn()}>
                  <PlayIcon />
                  Bắt đầu học
                </AppLink>
              </Button>
            </>
          ) : (
            <Finished summary={summary} started={started} hasNewLeft={hasNewLeft} streak={streak} />
          )}
        </section>

        <div className="en-rise" style={order(3)}>
          <Section title="Tiến độ">
            <ListGroup>
              <ListRow title="Đã học" trailing={<span className="tnum">{summary.learned} từ</span>} />
              <ListRow title="Đã thuộc" trailing={<span className="tnum">{summary.mastered} từ</span>} />
              <ListRow title="Chuỗi dài nhất" trailing={<span className="tnum">{longestStreak(days)} ngày</span>} />
            </ListGroup>
          </Section>
        </div>

        <div className="en-rise" style={order(4)}>
          <Section title="Kho từ">
            <ListGroup>
              <ListRow
                href={englishPaths.words()}
                leading={<BookOpenIcon className="size-5 text-muted-foreground" />}
                title="Kho từ vựng"
                subtitle={`${BANK.length} từ, ${TOPICS.length} chủ đề`}
                chevron
              />
              <ListRow
                href={englishPaths.list(OWN_TOPIC_ID)}
                leading={<PlusIcon className="size-5 text-muted-foreground" />}
                title="Từ bạn thêm"
                subtitle={own.length > 0 ? `${own.length} từ` : 'Gặp từ mới thì thêm vào đây'}
                chevron
              />
            </ListGroup>
          </Section>
        </div>
      </PageBody>

      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        owned={owned}
        onChange={englishStore.updateSettings}
      />
    </>
  )
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div>
      <p className="tnum text-display font-semibold">{value}</p>
      <p className="text-small text-muted-foreground">{label}</p>
    </div>
  )
}

/** Thẻ hôm nay khi không còn việc: báo ngày mai, và cho học thêm nếu muốn. */
function Finished({ summary, started, hasNewLeft, streak }: { summary: Overview; started: boolean; hasNewLeft: boolean; streak: number }) {
  const tomorrow =
    summary.dueTomorrow > 0
      ? `Ngày mai ôn ${summary.dueTomorrow} từ.`
      : hasNewLeft
        ? 'Ngày mai lại có từ mới.'
        : 'Bạn đã học hết kho từ. Thêm từ mới để học tiếp.'

  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      {started && (
        <div className="mb-2 flex size-11 items-center justify-center rounded-full bg-positive-soft text-positive">
          <CheckIcon className="size-5" aria-hidden="true" />
        </div>
      )}
      <h2 className="text-title font-semibold">{started ? 'Xong phần hôm nay' : 'Chưa có từ để học'}</h2>
      <p className="text-small text-muted-foreground">
        {started ? tomorrow : 'Bật lại một chủ đề trong kho từ, hoặc thêm từ của bạn.'}
      </p>
      {streak > 0 && <p className="text-small text-muted-foreground">{streak} ngày liền</p>}
      <div className="mt-3 flex flex-col items-center gap-2">
        {hasNewLeft && (
          <Button variant="soft" asChild>
            <AppLink href={englishPaths.learn('more')}>Học thêm {EXTRA_NEW} từ mới</AppLink>
          </Button>
        )}
        {summary.learned > 0 && (
          <Button variant="outline" asChild>
            <AppLink href={englishPaths.learn('practice')}>Ôn lại từ đã học</AppLink>
          </Button>
        )}
      </div>
    </div>
  )
}
