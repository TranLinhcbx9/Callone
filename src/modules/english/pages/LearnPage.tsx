import { CheckIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useSearchParams } from 'react-router'
import '@/modules/english/motion.css'
import { ChoiceQuiz } from '@/modules/english/components/ChoiceQuiz'
import { Feedback } from '@/modules/english/components/Feedback'
import { IntroCard } from '@/modules/english/components/IntroCard'
import { ProgressBar } from '@/modules/english/components/ProgressBar'
import { SessionSummary } from '@/modules/english/components/SessionSummary'
import { TypeQuiz } from '@/modules/english/components/TypeQuiz'
import { isCorrectAnswer, letterHint, maskExample } from '@/modules/english/domain/answer'
import { BANK } from '@/modules/english/domain/bank'
import { pickOptions } from '@/modules/english/domain/question'
import { seededRandom } from '@/modules/english/domain/random'
import {
  advance,
  answer,
  applyAnswer,
  createSession,
  currentStep,
  sessionCount,
  skipKnown,
  summarize,
  type Mode,
} from '@/modules/english/domain/session'
import { currentStreak } from '@/modules/english/domain/streak'
import { overview } from '@/modules/english/domain/today'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { englishPaths, parseMode } from '@/modules/english/paths'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { useGoBack } from '@/shared/hooks/useGoBack'
import { todayIsoDate } from '@/shared/lib/date'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { BottomBar } from '@/shared/ui/StickyBar'

const TITLES: Record<Mode, string> = { today: 'Bài hôm nay', more: 'Học thêm', practice: 'Ôn lại' }

/** Cú chạm đến sớm hơn chừng này sau khi thẻ đổi là cú thứ hai của một lần bấm đúp. */
const TAP_GUARD_MS = 350

export function LearnPage() {
  const [params] = useSearchParams()
  const mode = parseMode(params.get('mode'))
  // "Ôn tiếp" dựng một bài mới mà không đổi đường dẫn.
  const [round, setRound] = useState(0)
  return <Lesson key={`${mode}-${round}`} mode={mode} onAgain={() => setRound((value) => value + 1)} />
}

/** Bài được dựng một lần từ dữ liệu lúc vào trang: trả lời xong không làm hàng thẻ xáo lại. */
function startLesson(mode: Mode, canSpeak: boolean) {
  const { words: own, progress, settings } = englishStore.getState()
  const words = [...own, ...BANK]
  const seed = Math.floor(Math.random() * 2 ** 31)
  const rng = seededRandom(seed)
  const session = createSession({ words, progress, settings, today: todayIsoDate(), mode, canSpeak, rng })
  return { words, byId: new Map(words.map((word) => [word.id, word])), seed, session }
}

interface Picked {
  position: number
  value: string
  correct: boolean
}

function Lesson({ mode, onAgain }: { mode: Mode; onAgain: () => void }) {
  useDocumentTitle(TITLES[mode])
  const { supported, speakingId, speak } = useSpeech()
  const { progress, settings, days } = useEnglishState()
  const [start] = useState(() => startLesson(mode, supported))
  const [session, setSession] = useState(start.session)
  const [picked, setPicked] = useState<Picked | null>(null)
  const [typed, setTyped] = useState({ position: -1, text: '' })
  const [revealed, setRevealed] = useState(-1)
  const continueRef = useRef<HTMLButtonElement>(null)

  const { position } = session
  const step = currentStep(session)
  const word = step ? start.byId.get(step.wordId) : undefined
  const answered = picked?.position === position ? picked : null
  const kind = !step
    ? null
    : step.type === 'intro'
      ? 'intro'
      : step.kind === 'listen' && revealed === position
        ? 'meaning'
        : step.kind
  const options = useMemo(
    () =>
      word && kind && kind !== 'intro' && kind !== 'type'
        ? pickOptions(word, start.words, seededRandom(start.seed + position))
        : [],
    [word, kind, start, position],
  )

  // Câu có hiện từ tiếng Anh (hoặc câu nghe) thì đọc ngay khi hiện.
  useEffect(() => {
    if (!word || !settings.autoSpeak) return
    if (kind === 'intro' || kind === 'meaning' || kind === 'listen') speak(word.en)
  }, [position, word, kind, settings.autoSpeak, speak])

  const finished = step === null
  const answeredAny = Object.keys(session.firstTry).length > 0
  useEffect(() => {
    if (finished && answeredAny) englishStore.recordDay(todayIsoDate())
  }, [finished, answeredAny])

  // Trả lời xong thì Enter đi tiếp được ngay, và bàn phím điện thoại tự thu.
  useEffect(() => {
    if (answered) continueRef.current?.focus()
  }, [answered])

  // Nhớ lúc thẻ vừa đổi (sang thẻ khác, hay vừa trả lời) để bỏ qua cú chạm thừa của một lần bấm đúp.
  // Phải tính theo thời gian: iPhone báo detail = 1 cho cả hai cú, và cú thứ hai có thể rơi trúng nút khác.
  // Theo session chứ không theo position: "Biết rồi" thế từ khác vào đúng chỗ cũ.
  const changedAt = useRef(0)
  useEffect(() => {
    changedAt.current = performance.now()
  }, [session, picked])
  const doubleTap = (event: MouseEvent) => event.detail > 1 || performance.now() - changedAt.current < TAP_GUARD_MS

  // Về bằng cách lùi lịch sử: đẩy thêm một mục thì Back lại mở bài, "học thêm" lại phát thêm từ.
  const goHome = useGoBack(englishPaths.home())

  function grade(value: string, correct: boolean) {
    if (!word || step?.type !== 'quiz' || answered) return
    if (!step.retry) {
      const before = englishStore.getState().progress[word.id]
      englishStore.setProgress(word.id, applyAnswer(before, correct, mode, todayIsoDate()))
    }
    setPicked({ position, value, correct })
    // Đúng câu cuối là xong bài, kể cả khi người học đóng app luôn mà không bấm "Tiếp tục".
    if (correct && position === session.queue.length - 1) englishStore.recordDay(todayIsoDate())
    // Câu giấu từ tiếng Anh thì đọc lên sau khi trả lời, để nhớ cả cách phát âm.
    if (settings.autoSpeak && (kind === 'word' || kind === 'type')) speak(word.en)
  }

  function next(event: MouseEvent) {
    if (doubleTap(event)) return
    if (kind === 'intro') setSession(advance(session))
    else if (answered) setSession(answer(session, answered.correct))
  }

  function skip(event: MouseEvent) {
    if (doubleTap(event) || !word) return
    englishStore.setProgress(word.id, { status: 'known', since: todayIsoDate() })
    setSession(skipKnown(session))
  }

  const count = sessionCount(session)
  const summary = summarize(session)
  const remaining = finished ? overview(start.words, progress, settings, todayIsoDate()).due : 0
  const again = mode === 'today' && remaining > 0
  const say = word && supported ? () => speak(word.en) : undefined
  const speaking = word !== undefined && speakingId === word.en
  const typedText = typed.position === position ? typed.text : ''

  return (
    <>
      <PageHeader
        title={TITLES[mode]}
        subtitle={step ? `${count.done}/${count.total} từ` : undefined}
        backHref={englishPaths.home()}
        backIcon="close"
      >
        {step && (
          <div className="px-4 pb-2">
            <ProgressBar done={count.done} total={count.total} />
          </div>
        )}
      </PageHeader>

      <PageBody padBottom>
        {word && kind ? (
          <div
            // Kèm id của từ: "Biết rồi" thế từ khác vào đúng vị trí cũ, thẻ vẫn phải là thẻ mới.
            key={`${position}-${word.id}`}
            data-testid="lesson-card"
            data-word={word.id}
            data-kind={kind}
            className="en-card-in flex flex-col gap-4"
          >
            {kind === 'intro' && <IntroCard word={word} onSpeak={say} />}
            {kind === 'meaning' && (
              <ChoiceQuiz
                instruction="Nghĩa là gì?"
                prompt={word.en}
                promptLang="en"
                onSpeak={say}
                speaking={speaking}
                options={options.map((option) => ({ id: option.id, label: option.vi }))}
                answerId={word.id}
                pickedId={answered?.value ?? null}
                onPick={(id) => grade(id, id === word.id)}
              />
            )}
            {kind === 'listen' && (
              <ChoiceQuiz
                instruction="Bạn nghe được từ có nghĩa gì?"
                listening
                onSpeak={say}
                speaking={speaking}
                onReveal={() => setRevealed(position)}
                options={options.map((option) => ({ id: option.id, label: option.vi }))}
                answerId={word.id}
                pickedId={answered?.value ?? null}
                onPick={(id) => grade(id, id === word.id)}
              />
            )}
            {kind === 'word' && (
              <ChoiceQuiz
                instruction="Từ nào có nghĩa này?"
                prompt={word.vi}
                options={options.map((option) => ({ id: option.id, label: option.en, lang: 'en' }))}
                answerId={word.id}
                pickedId={answered?.value ?? null}
                onPick={(id) => grade(id, id === word.id)}
              />
            )}
            {kind === 'type' && (
              <TypeQuiz
                meaning={word.vi}
                hint={hintFor(word.en)}
                example={word.example ? maskExample(word.example, word.en) : undefined}
                exampleVi={word.exampleVi}
                value={typedText}
                onChange={(text) => setTyped({ position, text })}
                onSubmit={() => typedText.trim() && grade(typedText, isCorrectAnswer(typedText, word.en))}
                onGiveUp={() => grade('', false)}
                answered={answered !== null}
              />
            )}
            {answered && (
              <Feedback
                correct={answered.correct}
                answer={kind === 'meaning' ? word.vi : kind === 'listen' ? `${word.en}: ${word.vi}` : word.en}
                onSpeak={kind === 'meaning' ? undefined : say}
              />
            )}
          </div>
        ) : summary.total > 0 ? (
          <SessionSummary
            total={summary.total}
            correct={summary.correct}
            fresh={summary.fresh}
            streak={currentStreak(days, todayIsoDate())}
            missed={summary.missed.flatMap((id) => start.byId.get(id) ?? [])}
          />
        ) : (
          <EmptyState
            className="pt-24"
            icon={<CheckIcon />}
            title="Chưa có gì để học lúc này"
            description="Quay lại vào ngày mai, hoặc thêm từ của bạn vào kho."
          />
        )}
      </PageBody>

      {(kind === 'intro' || answered || !step) && (
        <BottomBar>
          {kind === 'intro' ? (
            <>
              <Button variant="outline" size="lg" onClick={skip}>
                Biết rồi
              </Button>
              <Button size="lg" className="flex-1" onClick={next}>
                Tiếp tục
              </Button>
            </>
          ) : step ? (
            <Button ref={continueRef} size="lg" className="flex-1" onClick={next}>
              Tiếp tục
            </Button>
          ) : (
            <>
              <Button variant={again ? 'outline' : 'default'} size="lg" className="flex-1" asChild>
                <AppLink
                  href={englishPaths.home()}
                  onClick={(event) => {
                    // Bấm kèm Ctrl, Cmd, Shift hay chuột giữa là mở tab mới: để trình duyệt tự xử lý.
                    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                    event.preventDefault()
                    goHome()
                  }}
                >
                  Về trang chính
                </AppLink>
              </Button>
              {again && (
                <Button size="lg" className="flex-1" onClick={onAgain}>
                  Ôn tiếp {remaining} từ
                </Button>
              )}
            </>
          )}
        </BottomBar>
      )}
    </>
  )
}

function hintFor(en: string): string {
  const { first, letters, words } = letterHint(en)
  const count = words > 1 ? `${words} từ, ${letters} chữ cái` : `${letters} chữ cái`
  return `Bắt đầu bằng chữ ${first}, ${count}`
}
