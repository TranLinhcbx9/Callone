import { CheckIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useSearchParams } from 'react-router'
import '@/modules/english/motion.css'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { TileBuilder } from '@/modules/english/components/TileBuilder'
import { talkSlice } from '@/modules/english/data/talk'
import { seededRandom } from '@/modules/english/domain/random'
import type { Mode } from '@/modules/english/domain/session'
import { endMark, isBuilt } from '@/modules/english/domain/tiles'
import { AnswerPanel } from '@/modules/english/features/phrases/components/AnswerPanel'
import { FlipCard } from '@/modules/english/features/phrases/components/FlipCard'
import { GROUP_ICONS } from '@/modules/english/features/phrases/components/groupIcons'
import { IntroPhrase } from '@/modules/english/features/phrases/components/IntroPhrase'
import { Prompt } from '@/modules/english/features/phrases/components/Prompt'
import { RoundSummary } from '@/modules/english/features/phrases/components/RoundSummary'
import { ALL_PHRASES, GROUP_BY_PHRASE, PHRASE_BY_ID, SOURCES } from '@/modules/english/features/phrases/content/library'
import { phrasesSlice } from '@/modules/english/features/phrases/data/phrases'
import {
  advance,
  answer,
  createPhraseSession,
  currentStep,
  endsRound,
  gradePhrase,
  sessionCount,
  summarizeRound,
  trayOf,
} from '@/modules/english/features/phrases/domain/phraseSession'
import { DUE_LIMIT, duePhrases, orderedPhrases } from '@/modules/english/features/phrases/domain/phraseToday'
import { phrasesPaths } from '@/modules/english/features/phrases/paths'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { useToday } from '@/modules/english/hooks/useToday'
import { parseMode } from '@/modules/english/paths'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { todayIsoDate } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'

const TITLES: Record<Mode, string> = { today: 'Mẫu câu', more: 'Học thêm câu', practice: 'Luyện lại' }
const CARD_LABELS = { intro: 'Câu mới', tiles: 'Ghép câu', flip: 'Nói rồi lật thẻ' } as const

export function PhraseReviewPage() {
  const [params] = useSearchParams()
  const mode = parseMode(params.get('mode'))
  // "Ôn tiếp" dựng một lượt mới mà không đổi đường dẫn.
  const [round, setRound] = useState(0)
  return <Round key={`${mode}-${round}`} mode={mode} again={round > 0} onAgain={() => setRound((value) => value + 1)} />
}

/** Lượt ôn được dựng một lần từ dữ liệu lúc vào trang: chấm xong không làm hàng thẻ xáo lại. */
function startRound(mode: Mode) {
  const seed = Math.floor(Math.random() * 2 ** 31)
  const session = createPhraseSession({
    ordered: orderedPhrases({ ...SOURCES, talk: talkSlice.get() }),
    progress: phrasesSlice.get(),
    today: todayIsoDate(),
    mode,
    rng: seededRandom(seed),
  })
  return { session, seed }
}

interface Graded {
  position: number
  passed: boolean
  /** Bấm "Chưa nhớ": không còn gì để tô đúng sai trên mảnh. */
  gaveUp: boolean
  /** Đúng nhưng theo một thứ tự khác câu mẫu. */
  otherOrder: boolean
}

interface RoundProps {
  mode: Mode
  /** Lượt nối tiếp: nút vừa bấm đã biến mất nên thẻ đầu phải nhận focus. */
  again: boolean
  onAgain: () => void
}

function Round({ mode, again, onAgain }: RoundProps) {
  useDocumentTitle(TITLES[mode])
  const { supported, speakingId, speak, stop, unlock } = useSpeech()
  const { autoSpeak } = useEnglishState().settings
  const progress = useSlice(phrasesSlice)
  const today = useToday()
  const reducedMotion = useReducedMotion()

  const [start] = useState(() => startRound(mode))
  const [session, setSession] = useState(start.session)
  const [built, setBuilt] = useState<{ position: number; keys: string[] }>({ position: -1, keys: [] })
  const [graded, setGraded] = useState<Graded | null>(null)
  const [flippedAt, setFlippedAt] = useState(-1)

  const bodyRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const backRef = useRef<HTMLDivElement>(null)
  const answerRef = useRef<HTMLDivElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)

  const { position } = session
  const step = currentStep(session)
  const phrase = step ? PHRASE_BY_ID.get(step.id) : undefined
  const kind = !step ? null : step.type === 'intro' ? 'intro' : step.kind
  const result = graded?.position === position ? graded : null
  const flipped = flippedAt === position
  const keys = built.position === position ? built.keys : []
  const tray = useMemo(
    () => (phrase && kind === 'tiles' ? trayOf(phrase, seededRandom(start.seed + position)) : []),
    [phrase, kind, start, position],
  )

  // "Lật thẻ" và hai nút tự chấm nằm cùng chỗ: cú chạm thứ hai của một lần bấm đúp không được tính.
  const tooSoon = useTapGuard(`${position}:${result !== null}:${flipped}`)
  function guard(event: MouseEvent) {
    if (!tooSoon(event)) return
    event.preventDefault()
    event.stopPropagation()
  }

  // Câu mới thì đọc ngay khi hiện. Câu hỏi không tự đọc, vì đọc là lộ đáp án.
  useEffect(() => {
    if (autoSpeak && phrase && kind === 'intro') speak(phrase.en)
  }, [position, phrase, kind, autoSpeak, speak])

  useEffect(() => {
    if (position === 0 && !again) return
    if (bodyRef.current) bodyRef.current.scrollTop = 0
    cardRef.current?.focus({ preventScroll: true })
  }, [position, again])

  useEffect(() => {
    if (flipped) backRef.current?.focus({ preventScroll: true })
  }, [flipped])

  useEffect(() => {
    if (!result) return
    continueRef.current?.focus({ preventScroll: true })
    answerRef.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [result, reducedMotion])

  /** Lưu ngay lúc chấm, không đợi bấm đi tiếp. */
  function record(passed: boolean) {
    if (!step) return
    const day = todayIsoDate()
    phrasesSlice.update((map) => gradePhrase(map, step, passed, mode, day))
    if (endsRound(session, passed)) englishStore.recordDay(day)
  }

  function gradeTiles(passed: boolean, { gaveUp = false, otherOrder = false } = {}) {
    if (!phrase || result) return
    record(passed)
    setGraded({ position, passed, gaveUp, otherOrder })
    if (autoSpeak) speak(phrase.en)
  }

  function check() {
    if (!phrase) return
    const byKey = new Map(tray.map((tile) => [tile.key, tile]))
    const picked = keys.flatMap((key) => byKey.get(key) ?? [])
    const passed = isBuilt(picked, phrase.en, phrase.orders)
    gradeTiles(passed, { otherOrder: passed && !isBuilt(picked, phrase.en) })
  }

  function flip() {
    if (!phrase) return
    setFlippedAt(position)
    if (autoSpeak) speak(phrase.en)
  }

  function selfGrade(passed: boolean) {
    stop()
    record(passed)
    setSession(answer(session, passed))
  }

  function next() {
    stop()
    if (kind === 'intro') setSession(advance(session))
    else if (result) setSession(answer(session, result.passed))
  }

  const empty = session.queue.length === 0
  const count = sessionCount(session)
  const summary = summarizeRound(session)
  const remaining = !step && !empty ? duePhrases(ALL_PHRASES, progress, today).length : 0
  const more = mode === 'today' && remaining > 0
  const group = phrase && GROUP_BY_PHRASE.get(phrase.id)
  const tile = group && { icon: GROUP_ICONS[group.icon], hue: group.hue }
  const say = phrase && supported ? () => speak(phrase.en) : undefined
  const speaking = phrase !== undefined && speakingId === phrase.en

  // Mỗi nút một key: nút đang giữ focus không được biến thành nút khác.
  const footer = empty ? (
    <ExitLink key="exit" href={phrasesPaths.list()} className="flex-1">
      Về danh sách
    </ExitLink>
  ) : !step ? (
    <>
      <ExitLink key="exit" href={phrasesPaths.list()} variant={more ? 'outline' : 'default'} className="flex-1">
        Về danh sách
      </ExitLink>
      {more && (
        <Button
          key="again"
          size="lg"
          className="flex-1"
          onClick={() => {
            unlock()
            onAgain()
          }}
        >
          Ôn tiếp {Math.min(DUE_LIMIT, remaining)} câu
        </Button>
      )}
    </>
  ) : kind === 'intro' ? (
    <Button key="intro-next" size="lg" className="flex-1" onClick={next}>
      Tiếp tục
    </Button>
  ) : kind === 'tiles' ? (
    result ? (
      <Button key="tiles-next" ref={continueRef} size="lg" className="flex-1" onClick={next}>
        Tiếp tục
      </Button>
    ) : (
      <>
        <Button key="give-up" variant="outline" size="lg" onClick={() => gradeTiles(false, { gaveUp: true })}>
          Chưa nhớ
        </Button>
        {/* Phải dùng hết mảnh: bấm nhầm khi câu còn dở sẽ mất mức nhớ. */}
        <Button key="check" size="lg" className="flex-1" disabled={keys.length < tray.length} onClick={check}>
          Kiểm tra
        </Button>
      </>
    )
  ) : flipped ? (
    <>
      <Button key="not-said" variant="outline" size="lg" className="flex-1" onClick={() => selfGrade(false)}>
        Chưa nói được
      </Button>
      <Button key="said" size="lg" className="flex-1" onClick={() => selfGrade(true)}>
        Nói được
      </Button>
    </>
  ) : (
    <Button key="flip" size="lg" className="flex-1" onClick={flip}>
      Lật thẻ
    </Button>
  )

  return (
    <LessonShell
      title={TITLES[mode]}
      backHref={phrasesPaths.list()}
      done={step ? count.done : undefined}
      total={step ? count.total : undefined}
      subtitle={step ? `${count.done}/${count.total}` : undefined}
      bodyRef={bodyRef}
      footer={
        <div className="flex gap-2" onClickCapture={guard}>
          {footer}
        </div>
      }
    >
      {empty ? (
        <EmptyState
          className="pt-24"
          icon={<CheckIcon />}
          title={mode === 'practice' ? 'Chưa có câu để luyện lại' : 'Xong mẫu câu hôm nay'}
        />
      ) : !step ? (
        <div ref={cardRef} tabIndex={-1} role="group" aria-label="Kết quả lượt ôn" className="outline-none">
          <RoundSummary
            total={summary.total}
            correct={summary.correct}
            fresh={summary.fresh}
            missed={summary.missed.flatMap((id) => PHRASE_BY_ID.get(id) ?? [])}
            speakingId={speakingId}
            onSpeak={supported ? (en) => speak(en) : undefined}
          />
        </div>
      ) : (
        phrase &&
        kind &&
        tile && (
          <div
            key={`${position}-${phrase.id}`}
            ref={cardRef}
            data-testid="phrase-card"
            data-phrase={phrase.id}
            data-kind={kind}
            tabIndex={-1}
            role="group"
            aria-label={CARD_LABELS[kind]}
            className={cn('en-card-in flex flex-col gap-6 outline-none', kind !== 'tiles' && 'my-auto')}
          >
            {kind === 'intro' && (
              <IntroPhrase
                phrase={phrase}
                tile={tile}
                order={session.fresh.indexOf(phrase.id) + 1}
                count={session.fresh.length}
                onSpeak={say}
                speaking={speaking}
              />
            )}
            {kind === 'tiles' && (
              <>
                <Prompt cue={phrase.cue} vi={phrase.vi} />
                {!result?.gaveUp && (
                  <TileBuilder
                    tiles={tray}
                    picked={keys}
                    end={endMark(phrase.en)}
                    result={result ? result.passed : null}
                    onChange={(next) => setBuilt({ position, keys: next })}
                  />
                )}
                {/* Vùng live có sẵn từ trước, nội dung hiện sau thì trình đọc màn hình mới đọc. */}
                <div ref={answerRef} aria-live="polite">
                  {result && (
                    <AnswerPanel
                      phrase={phrase}
                      caption={!result.passed ? 'Câu đúng' : result.otherOrder ? 'Bạn ghép cũng đúng. Câu mẫu là:' : undefined}
                      onSpeak={say}
                      speaking={speaking}
                    />
                  )}
                </div>
              </>
            )}
            {kind === 'flip' && (
              <FlipCard
                phrase={phrase}
                tile={tile}
                flipped={flipped}
                backRef={backRef}
                onSpeak={say}
                speaking={speaking}
              />
            )}
          </div>
        )
      )}
    </LessonShell>
  )
}
