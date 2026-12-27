import { useState } from 'react'
import { HeadphonesIcon, ListChecksIcon, PuzzleIcon, Volume2Icon, VolumeXIcon } from 'lucide-react'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { IconTile } from '@/modules/english/components/IconTile'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { SITUATIONS } from '@/modules/english/content/situations'
import { SoundWaves } from '@/modules/english/features/listen/components/SoundWaves'
import { PAIRS } from '@/modules/english/features/listen/content/pairs'
import { listenSlice } from '@/modules/english/features/listen/data/listen'
import { buildRound, dictationSentences, distractorPool } from '@/modules/english/features/listen/domain/round'
import type { Question } from '@/modules/english/features/listen/domain/types'
import { ListenRound } from '@/modules/english/features/listen/pages/ListenRound'
import { seededRandom } from '@/modules/english/domain/random'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { englishPaths } from '@/modules/english/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'

const TITLE = 'Luyện nghe'
const TEST_SENTENCE = 'Can you hear me?'

const KINDS = [
  { icon: ListChecksIcon, title: 'Nghe rồi chọn', text: 'Hai câu gần giống nhau, bạn nghe được câu nào?' },
  { icon: PuzzleIcon, title: 'Nghe rồi ghép', text: 'Xếp các từ thành câu vừa nghe' },
]

function newRound(): Question[] {
  return buildRound({
    pairs: PAIRS,
    sentences: dictationSentences(SITUATIONS),
    pool: distractorPool(SITUATIONS),
    missed: listenSlice.get().missed,
    rng: seededRandom(Math.floor(Math.random() * 2 ** 31)),
  })
}

export function ListenPage() {
  useDocumentTitle(TITLE)
  const { supported, speakingId, speak, stop, unlock } = useSpeech()
  const [round, setRound] = useState<{ n: number; questions: Question[] } | null>(null)

  function start() {
    stop()
    unlock()
    const questions = newRound()
    if (questions.length > 0) setRound({ n: (round?.n ?? 0) + 1, questions })
  }

  if (!supported) {
    return (
      <LessonShell title={TITLE} backHref={englishPaths.home()}>
        <EmptyState
          className="my-auto"
          icon={<VolumeXIcon />}
          title="Máy này không đọc được tiếng Anh"
          description="Bài nghe cần giọng đọc của máy. Bạn thử mở bằng trình duyệt khác."
          action={<ExitLink href={englishPaths.home()}>Về trang chính</ExitLink>}
        />
      </LessonShell>
    )
  }

  if (round) return <ListenRound key={round.n} questions={round.questions} onAgain={start} />

  return (
    <LessonShell
      title={TITLE}
      backHref={englishPaths.home()}
      footer={
        <Button size="lg" className="w-full" onClick={start}>
          Bắt đầu
        </Button>
      }
    >
      <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
        <div className="py-2">
          <SoundWaves active={speakingId === 'test'}>
            <IconTile icon={HeadphonesIcon} hue={262} size="lg" />
          </SoundWaves>
        </div>
        <p className="max-w-64 text-body">10 câu, khoảng 3 phút. Bật tiếng hoặc đeo tai nghe.</p>
        <Button type="button" variant="outline" onClick={() => speak(TEST_SENTENCE, { id: 'test' })}>
          <Volume2Icon />
          Nghe thử
        </Button>
        <ul className="mt-2 w-full divide-y divide-border rounded-xl border border-border bg-card text-left shadow-xs">
          {KINDS.map(({ icon: Icon, title, text }) => (
            <li key={title} className="flex items-center gap-3 px-4 py-3">
              <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-body font-medium">{title}</p>
                <p className="text-small text-muted-foreground">{text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </LessonShell>
  )
}
