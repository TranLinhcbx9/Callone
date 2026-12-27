import { useEffect, useRef, type MouseEvent } from 'react'
import { FlameIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { AnswerFooter } from '@/modules/english/features/quick/components/AnswerFooter'
import { QuestionView } from '@/modules/english/features/quick/components/QuestionView'
import { ResultScreen } from '@/modules/english/features/quick/components/ResultScreen'
import { StartScreen } from '@/modules/english/features/quick/components/StartScreen'
import { quickSlice, setTimer } from '@/modules/english/features/quick/data/quick'
import { correctCount, STREAK_FROM, streakOf } from '@/modules/english/features/quick/domain/round'
import { findPrompt, useRound } from '@/modules/english/features/quick/hooks/useRound'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { englishPaths } from '@/modules/english/paths'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'

export function QuickPage() {
  useDocumentTitle('Phản xạ')
  const data = useSlice(quickSlice)
  const { round, prompt, choices, left, start, reveal, pick, next, replay, sayReply, stale, supported, speakingId } = useRound()

  const phase = round?.phase
  const index = round?.index
  const playing = round && round.phase !== 'done' && prompt ? { ...round, phase: round.phase, prompt } : null
  // Kết quả của câu đang xem đáp án.
  const result = phase === 'feedback' ? (round?.results.at(-1) ?? null) : null
  const streak = round ? streakOf(round.results) : 0

  const bodyRef = useRef<HTMLDivElement>(null)
  const questionRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const nextRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    const body = bodyRef.current
    if (!phase || !body) return
    if (phase === 'feedback') {
      nextRef.current?.focus({ preventScroll: true })
      body.scrollTop = body.scrollHeight
      return
    }
    body.scrollTop = 0
    // Chỉ nhận focus khi nút vừa bấm đã biến mất, không giật focus của nơi khác.
    if (document.activeElement !== document.body) return
    const target = phase === 'done' ? headingRef.current : questionRef.current
    target?.focus({ preventScroll: true })
  }, [index, phase])

  // Chặn một chỗ cho cả khu chân: cú chạm thứ hai của một lần bấm đúp không được rơi vào nút vừa hiện. Cú chạm tới
  // đúng lúc vừa hết giờ cũng bỏ, vì ReplyOptions nhớ cú chạm và sẽ đọc "Đúng" cho một câu đã hết giờ.
  const guard = useTapGuard(round ? `${round.seed}-${round.index}-${round.phase}` : 'start')
  const guardTap = (event: MouseEvent) => {
    if (!round || (!guard(event) && !stale())) return
    event.preventDefault()
    event.stopPropagation()
  }

  const footer = (
    <div onClickCapture={guardTap}>
      {!round && (
        <Button type="button" size="lg" className="w-full" onClick={start}>
          Bắt đầu
        </Button>
      )}
      {playing && (
        <AnswerFooter
          phase={playing.phase}
          cue={playing.prompt.cue}
          choices={choices}
          questionKey={`${playing.seed}-${playing.index}`}
          result={result}
          onReveal={reveal}
          onPick={pick}
          onNext={next}
          nextRef={nextRef}
        />
      )}
      {phase === 'done' && (
        <div className="flex gap-2">
          <ExitLink href={englishPaths.home()} variant="outline" className="flex-1">
            Về trang chính
          </ExitLink>
          <Button type="button" size="lg" className="flex-1" onClick={start}>
            Chơi tiếp
          </Button>
        </div>
      )}
    </div>
  )

  return (
    <LessonShell
      title="Phản xạ"
      backHref={englishPaths.home()}
      done={playing?.results.length}
      total={playing?.ids.length}
      subtitle={playing ? `${playing.index + 1}/${playing.ids.length}` : undefined}
      bodyRef={bodyRef}
      footer={footer}
    >
      {/* Luôn gắn sẵn để trình đọc màn hình đọc được chữ mới. Đúng, sai thì ReplyOptions tự đọc. */}
      <p role="status" className="sr-only">
        {playing?.phase === 'answer' && <span lang="en">{playing.prompt.heard.en}</span>}
        {result?.outcome === 'timeout' && playing && (
          <>
            Hết giờ. Câu đúng: <span lang="en">{playing.prompt.reply.en}</span>
          </>
        )}
        {round?.phase === 'done' && `Xong lượt. Đúng ${correctCount(round.results)}/${round.results.length} câu`}
      </p>

      {!round && <StartScreen best={data.best} timer={data.timer} onTimerChange={setTimer} />}

      {playing && (
        <div className="flex flex-1 flex-col gap-3">
          {/* Chỗ cố định, để nhãn hiện ra không đẩy câu hỏi xuống. */}
          <div className="flex h-6 shrink-0 justify-center">
            {streak >= STREAK_FROM && (
              <Badge key={streak} variant="positive" className="en-pop">
                <FlameIcon aria-hidden="true" />
                <span className="tnum text-caption">Liên tiếp {streak}</span>
              </Badge>
            )}
          </div>
          <QuestionView
            key={playing.index}
            ref={questionRef}
            prompt={playing.prompt}
            phase={playing.phase}
            number={playing.index + 1}
            total={playing.ids.length}
            outcome={result?.outcome ?? null}
            left={left}
            held={playing.phase === 'answer' && (playing.clock?.holds.length ?? 0) > 0}
            speaking={speakingId === playing.prompt.id}
            onSpeak={supported ? replay : undefined}
          />
        </div>
      )}

      {round?.phase === 'done' && (
        <ResultScreen
          results={round.results}
          correct={correctCount(round.results)}
          best={data.best}
          missed={round.results.flatMap((item) => (item.outcome === 'right' ? [] : (findPrompt(item.id) ?? [])))}
          speakingId={speakingId}
          onSayReply={supported ? sayReply : undefined}
          headingRef={headingRef}
        />
      )}
    </LessonShell>
  )
}
