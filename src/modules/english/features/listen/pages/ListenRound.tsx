import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import '@/modules/english/motion.css'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { TileBuilder } from '@/modules/english/components/TileBuilder'
import { BigSpeaker } from '@/modules/english/features/listen/components/BigSpeaker'
import { Explanation } from '@/modules/english/features/listen/components/Explanation'
import { PairOptions } from '@/modules/english/features/listen/components/PairOptions'
import { ResultView } from '@/modules/english/features/listen/components/ResultView'
import { listenSlice, withAnswer } from '@/modules/english/features/listen/data/listen'
import { GIVE_UP, gradeDictation, gradePair, next, record, START } from '@/modules/english/features/listen/domain/play'
import { playedLine } from '@/modules/english/features/listen/domain/round'
import type { Answer, Question } from '@/modules/english/features/listen/domain/types'
import { endMark } from '@/modules/english/domain/tiles'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { SLOW_RATE, useSpeech } from '@/modules/english/hooks/useSpeech'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { englishPaths } from '@/modules/english/paths'
import { englishStore } from '@/modules/english/storage'
import { todayIsoDate } from '@/shared/lib/date'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export interface ListenRoundProps {
  questions: readonly Question[]
  /** Chơi lượt mới. Gọi ngay trong cú chạm, để còn mở được giọng đọc. */
  onAgain: () => void
}

/** Một lượt nghe, từ câu đầu tới kết quả. Lượt mới là một component mới nên không cần dọn state. */
export function ListenRound({ questions, onAgain }: ListenRoundProps) {
  const { speakingId, speak, stop } = useSpeech()
  const { settings } = useEnglishState()
  const reducedMotion = useReducedMotion()
  const [play, setPlay] = useState(START)
  const [built, setBuilt] = useState<string[]>([])
  const bodyRef = useRef<HTMLDivElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const continueRef = useRef<HTMLButtonElement>(null)
  const explanationRef = useRef<HTMLDivElement>(null)

  const { index, answer } = play
  const total = questions.length
  const question = questions[index]
  const doubleTap = useTapGuard(`${index}:${answer ? 'f' : 'a'}`)

  // Không theo answer: chấm xong không đọc lại.
  useEffect(() => {
    if (question && settings.autoSpeak) speak(playedLine(question).en, { id: 'main' })
  }, [question, settings.autoSpeak, speak])

  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    if (bodyRef.current) bodyRef.current.scrollTop = 0
  }, [index])

  useEffect(() => {
    if (!answer) return
    continueRef.current?.focus({ preventScroll: true })
    explanationRef.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion ? 'auto' : 'smooth' })
  }, [answer, reducedMotion])

  function grade(result: Answer, event: MouseEvent) {
    if (doubleTap(event) || !question || answer) return
    listenSlice.update((data) => withAnswer(data, question.id, result.correct))
    // Ghi ngay lúc chấm câu cuối: đóng app luôn vẫn được tính.
    if (index === total - 1) englishStore.recordDay(todayIsoDate())
    setPlay(record(play, result))
  }

  function advance(event: MouseEvent) {
    if (doubleTap(event)) return
    stop()
    setPlay(next(play))
    setBuilt([])
  }

  let footer: ReactNode
  if (!question) {
    footer = (
      <div className="flex flex-col gap-2">
        <ExitLink href={englishPaths.home()} variant="outline">
          Về trang chính
        </ExitLink>
        <Button key="again" size="lg" onClick={(event) => !doubleTap(event) && onAgain()}>
          Nghe tiếp
        </Button>
      </div>
    )
  } else if (answer) {
    footer = (
      <Button key="next" ref={continueRef} size="lg" className="w-full" onClick={advance}>
        Tiếp tục
      </Button>
    )
  } else if (question.kind === 'pair') {
    footer = (
      <Button key="give-up-pair" variant="ghost" size="lg" className="w-full" onClick={(event) => grade(GIVE_UP, event)}>
        Chịu, xem đáp án
      </Button>
    )
  } else {
    footer = (
      <div className="flex gap-2">
        <Button key="give-up" variant="outline" size="lg" onClick={(event) => grade(GIVE_UP, event)}>
          Chịu, xem đáp án
        </Button>
        <Button
          key="check"
          size="lg"
          className="flex-1"
          disabled={built.length === 0}
          onClick={(event) => grade(gradeDictation(question, built), event)}
        >
          Kiểm tra
        </Button>
      </div>
    )
  }

  const line = question ? playedLine(question) : null

  return (
    <LessonShell
      title="Luyện nghe"
      backHref={englishPaths.home()}
      subtitle={question ? `${index + 1}/${total}` : undefined}
      done={question ? index + (answer ? 1 : 0) : undefined}
      total={question ? total : undefined}
      footer={footer}
      bodyRef={bodyRef}
    >
      {question && line ? (
        <div
          key={index}
          data-testid="listen-question"
          data-kind={question.kind}
          data-question={question.id}
          className="en-card-in flex flex-col gap-5"
        >
          <h2 ref={headingRef} tabIndex={-1} className="text-center text-title font-semibold outline-none">
            {question.kind === 'pair' ? 'Bạn nghe được câu nào?' : 'Ghép lại câu bạn nghe'}
          </h2>
          <div className="flex flex-col items-center gap-1">
            <BigSpeaker
              speaking={speakingId === 'main'}
              onPlay={() => speak(line.en, { id: 'main' })}
              onSlow={() => speak(line.en, { id: 'main', rate: SLOW_RATE })}
            />
            {!settings.autoSpeak && <p className="text-small text-muted-foreground">Chạm loa để nghe</p>}
          </div>

          {question.kind === 'pair' ? (
            <PairOptions
              question={question}
              answer={answer}
              speakingId={speakingId}
              onPick={(side, event) => grade(gradePair(question, side), event)}
              onSpeak={(side) => speak(question.pair[side].en, { id: side })}
            />
          ) : (
            // Chịu khi chưa ghép gì thì dòng trống không có gì để so.
            !(answer?.gaveUp && built.length === 0) && (
              // Chịu giữa chừng: giữ phần đã ghép để so, nhưng không chấm nó là sai.
              <div inert={answer?.gaveUp} className={cn(answer?.gaveUp && 'opacity-60')}>
                <TileBuilder
                  tiles={question.tiles}
                  picked={built}
                  end={endMark(question.en)}
                  result={answer && !answer.gaveUp ? answer.correct : null}
                  onChange={setBuilt}
                />
              </div>
            )
          )}

          {answer && (
            <div ref={explanationRef} className="scroll-mb-5">
              <Explanation
                question={question}
                answer={answer}
                speaking={speakingId === 'answer'}
                onSpeak={() => speak(line.en, { id: 'answer' })}
              />
            </div>
          )}
        </div>
      ) : (
        <ResultView
          questions={questions}
          marks={play.marks}
          speakingId={speakingId}
          onSpeak={(id, en) => speak(en, { id })}
          headingRef={headingRef}
        />
      )}

      <p role="status" className="sr-only">
        {answer && question?.kind === 'pair' && (
          <>
            {answer.gaveUp ? 'Đáp án' : answer.correct ? 'Đúng' : 'Chưa đúng'}. <span lang="en">{question.pair[question.played].en}</span>{' '}
            {question.pair.note}
          </>
        )}
        {answer && question?.kind === 'dictation' && (
          <>
            Câu đúng: <span lang="en">{question.en}</span> {question.vi}
          </>
        )}
      </p>
    </LessonShell>
  )
}
