import { MicIcon } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type MouseEvent } from 'react'
import { useParams } from 'react-router'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { findSituation } from '@/modules/english/content/situations'
import type { Phrase, Situation } from '@/modules/english/content/types'
import { createRecorder } from '@/modules/english/features/speak/audio/recorder'
import { CompareCard } from '@/modules/english/features/speak/components/CompareCard'
import { DoneButton } from '@/modules/english/features/speak/components/DoneButton'
import { LevelMeter } from '@/modules/english/features/speak/components/LevelMeter'
import { LineCard } from '@/modules/english/features/speak/components/LineCard'
import { LinesSummary } from '@/modules/english/features/speak/components/LinesSummary'
import { ProblemFooter } from '@/modules/english/features/speak/components/ProblemFooter'
import { setAgain, speakSlice } from '@/modules/english/features/speak/data/speak'
import { LINE_CAP_MS } from '@/modules/english/features/speak/domain/detector'
import { initialLines, markedIds, reduceLines, type LinesEvent } from '@/modules/english/features/speak/domain/lines'
import { normalizePeak, trimSilence, type Take } from '@/modules/english/features/speak/domain/samples'
import { useCapture } from '@/modules/english/features/speak/hooks/useCapture'
import { usePageHidden } from '@/modules/english/features/speak/hooks/usePageHidden'
import { usePlayer } from '@/modules/english/features/speak/hooks/usePlayer'
import { UnknownLesson } from '@/modules/english/features/speak/pages/UnknownLesson'
import { speakPaths } from '@/modules/english/features/speak/paths'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { SLOW_RATE, useSpeech } from '@/modules/english/hooks/useSpeech'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { useWakeLock } from '@/modules/english/hooks/useWakeLock'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { todayIsoDate } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'

const OPEN_DELAY_MS = 250
/** Nghỉ giữa câu mẫu và giọng người học khi nghe liền hai giọng. */
const COMPARE_GAP_MS = 300

export function LinesPage() {
  const { id = '' } = useParams()
  const situation = findSituation(id)
  useDocumentTitle(situation ? `Từng câu: ${situation.title}` : 'Luyện nói')
  return situation ? <Lines key={situation.id} situation={situation} /> : <UnknownLesson />
}

function Lines({ situation }: { situation: Situation }) {
  const [state, setState] = useState(() => initialLines(situation.phrases.map((phrase) => phrase.id)))
  const stateRef = useRef(state)
  const send = useCallback((event: LinesEvent) => {
    const prev = stateRef.current
    const next = reduceLines(prev, event)
    if (next !== prev) {
      stateRef.current = next
      setState(next)
    }
    return { prev, next }
  }, [])

  const { phase, attempt, withMic, index, queue, ratings } = state
  const kind = phase.kind
  const phraseOf = (id: string) => situation.phrases.find((phrase) => phrase.id === id)!
  const phrase = phraseOf(queue[index]!)

  const data = useSlice(speakSlice)
  const { settings } = useEnglishState()
  const [recorder] = useState(() => createRecorder())
  useEffect(() => () => recorder.dispose(), [recorder])
  const speech = useSpeech()
  const { supported, speakingId, stop, unlock } = speech
  const player = usePlayer(speech, recorder)
  const { play, stop: stopPlayer } = player

  const [take, setTake] = useState<Take | null>(null)
  /** Đã ghi được lần nào chưa: để thôi nhắc chuyện quyền micro. */
  const [recorded, setRecorded] = useState(false)
  const delay = useRef(0)
  const captureAttempt = useRef(0)

  const primaryRef = useRef<HTMLButtonElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)

  const capture = useCapture({
    recorder,
    autoEnd: data.autoEnd,
    capMs: LINE_CAP_MS,
    onFirstFrame: () => send({ type: 'firstFrame', attempt: captureAttempt.current }),
    onDone: (raw) => {
      if (!raw) {
        send({ type: 'silent', attempt: captureAttempt.current })
        return
      }
      const { prev, next } = send({ type: 'recorded', attempt: captureAttempt.current })
      if (next === prev) return
      setTake(normalizePeak(trimSilence(raw)))
      setRecorded(true)
    },
    onLost: (reason) => send({ type: 'lost', attempt: captureAttempt.current, reason }),
  })
  const { start: startCapture, abort: abortCapture } = capture

  const wantsMic = kind === 'opening' || kind === 'recording'
  useEffect(() => {
    if (!wantsMic) return
    captureAttempt.current = attempt
    startCapture(delay.current)
    return abortCapture
  }, [attempt, wantsMic, startCapture, abortCapture])

  // Câu mới thì đọc mẫu nếu người học để đọc tự động.
  const autoText = kind === 'ready' && settings.autoSpeak && supported ? phrase.en : null
  const spoken = useRef('')
  // StrictMode gỡ rồi gắn lại ngay: câu đầu đã bị cắt nên phải đọc lại.
  useEffect(() => () => void (spoken.current = ''), [])
  useEffect(() => {
    const key = `${state.round}:${index}`
    if (autoText === null || spoken.current === key) return
    spoken.current = key
    play([{ key: 'model', text: autoText }])
  }, [autoText, index, state.round, play])

  usePageHidden(() => {
    abortCapture()
    stopPlayer()
    send({ type: 'hidden' })
  })

  useWakeLock(wantsMic)

  useEffect(() => {
    const target =
      kind === 'recording'
        ? doneRef
        : kind === 'summary'
          ? headingRef
          : kind === 'compare' || kind === 'silent' || kind === 'problem' || kind === 'paused'
            ? primaryRef
            : kind === 'ready' && attempt > 0
              ? footerRef
              : null
    target?.current?.focus({ preventScroll: true })
  }, [kind, index, attempt])

  const ignoreTap = useTapGuard(`${kind}:${index}:${attempt}`)
  const dropEarlyTap = (event: MouseEvent) => {
    if (!ignoreTap(event)) return
    event.preventDefault()
    event.stopPropagation()
  }

  const record = () => {
    delay.current = speakingId !== null || player.playingKey !== null ? OPEN_DELAY_MS : 0
    stop()
    stopPlayer()
    unlock()
    recorder.prepare()
    send({ type: 'record' })
  }

  const noMic = () => {
    abortCapture()
    send({ type: 'noMic' })
  }

  const rate = (good: boolean) => {
    stopPlayer()
    const { prev, next } = send({ type: 'rate', good })
    if (next === prev) return
    setAgain(phrase.id, !good)
    setTake(null)
    if (next.phase.kind === 'summary' && next.round === 0) englishStore.recordDay(todayIsoDate())
  }

  const model = supported ? () => play([{ key: 'model', text: phrase.en }]) : undefined
  const slow = supported ? () => play([{ key: 'model', text: phrase.en, rate: SLOW_RATE }]) : undefined
  const playBoth = () => {
    if (!take) return
    unlock()
    const own = { key: 'take', take }
    play(supported ? [{ key: 'model', text: phrase.en }, own] : [own], COMPARE_GAP_MS)
  }
  const marked = markedIds(state)

  const muteButton = withMic && (
    <Button type="button" variant="ghost" onClick={noMic}>
      Không ghi âm
    </Button>
  )

  const footer = () => {
    switch (phase.kind) {
      case 'ready':
        return withMic ? (
          <div className="flex flex-col items-center gap-2 text-center">
            {!recorded && index === 0 && (
              <p className="text-small text-muted-foreground">
                Trình duyệt sẽ hỏi quyền micro. Bản ghi chỉ nằm trong máy, rời bài là mất.
              </p>
            )}
            <Button type="button" size="icon-lg" className="size-20 rounded-full" aria-label="Bấm để ghi âm" onClick={record}>
              <MicIcon className="size-8" />
            </Button>
            <p aria-hidden="true" className="text-small text-muted-foreground">
              Bấm để ghi âm
            </p>
            {muteButton}
          </div>
        ) : (
          <div className="flex flex-col gap-2 text-center">
            <p className="text-small text-muted-foreground">Nói to rồi bấm</p>
            <DoneButton label="Mình nói xong" onClick={() => send({ type: 'said' })} />
          </div>
        )
      case 'opening':
      case 'recording':
        return (
          <div ref={capture.meterRef} className="en-card-in flex flex-col gap-2 text-center">
            {phase.kind === 'opening' ? (
              <p className="py-6 text-small text-muted-foreground">Đang mở micro…</p>
            ) : (
              <>
                <p className="text-small font-medium text-primary">Tới lượt bạn</p>
                <LevelMeter />
                <p className="tnum text-small text-muted-foreground">Đang ghi 0:{String(capture.seconds).padStart(2, '0')}</p>
                {capture.noisy && <p className="text-small text-muted-foreground">Xung quanh hơi ồn. Nói xong thì bấm Xong.</p>}
                {capture.nudge && !capture.started && (
                  <p className="text-small text-muted-foreground">Bạn cứ nói, máy đang ghi</p>
                )}
                <DoneButton ref={doneRef} onClick={capture.finish} />
              </>
            )}
            {muteButton}
          </div>
        )
      case 'compare':
        return (
          <div className="flex flex-col gap-2">
            {withMic && (
              <Button type="button" variant="outline" onClick={record}>
                Ghi lại
              </Button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="lg" variant="outline" onClick={() => rate(false)}>
                Cần luyện thêm
              </Button>
              <Button ref={primaryRef} type="button" size="lg" onClick={() => rate(true)}>
                Ổn rồi
              </Button>
            </div>
          </div>
        )
      case 'silent':
        return (
          <ProblemFooter kind="silent" primaryRef={primaryRef} onPrimary={record}>
            {muteButton}
          </ProblemFooter>
        )
      case 'problem':
        return (
          <ProblemFooter kind={phase.problem} primaryRef={primaryRef} onPrimary={record}>
            <Button type="button" variant="outline" onClick={noMic}>
              Luyện không ghi âm
            </Button>
          </ProblemFooter>
        )
      case 'paused':
        return (
          <ProblemFooter kind="paused" primaryRef={primaryRef} onPrimary={() => send({ type: 'resume' })}>
            {muteButton}
          </ProblemFooter>
        )
      case 'summary':
        return (
          <div className="flex flex-col gap-2">
            {marked.length > 0 && (
              <Button
                type="button"
                size="lg"
                variant="outline"
                onClick={() => {
                  stopPlayer()
                  send({ type: 'again' })
                }}
              >
                Luyện lại các câu này
              </Button>
            )}
            <ExitLink href={speakPaths.talk(situation.id)}>Về bài nói chuyện</ExitLink>
          </div>
        )
    }
  }

  const speakPhrase = (item: Phrase) => {
    unlock()
    play([{ key: item.id, text: item.en }])
  }

  return (
    <>
      <p role="status" className="sr-only">
        {kind === 'opening' ? `Tới lượt bạn, câu cần nói: ${phrase.vi}` : kind === 'compare' && take ? 'Đã ghi xong' : ''}
      </p>
      <LessonShell
        title={situation.title}
        backHref={speakPaths.talk(situation.id)}
        {...(kind === 'summary'
          ? undefined
          : { done: index, total: queue.length, subtitle: `${index + 1}/${queue.length}` })}
        footer={
          <div
            ref={footerRef}
            onClickCapture={dropEarlyTap}
            role="group"
            aria-label="Khu trả lời"
            tabIndex={-1}
            className="outline-none"
          >
            {footer()}
          </div>
        }
      >
        {kind === 'summary' ? (
          <LinesSummary
            phrases={queue.map(phraseOf)}
            ratings={ratings}
            celebrate={state.round === 0}
            headingRef={headingRef}
            playingKey={player.playingKey}
            onSpeak={supported ? speakPhrase : undefined}
          />
        ) : (
          <div className="flex flex-1 flex-col justify-center">
            {kind === 'compare' ? (
              <CompareCard
                key={index}
                phrase={phrase}
                take={take}
                playingKey={player.playingKey}
                onModel={model}
                onSlow={slow}
                onTake={() => take && play([{ key: 'take', take }])}
                onBoth={playBoth}
                onStop={stopPlayer}
              />
            ) : (
              <LineCard
                key={index}
                phrase={phrase}
                playingKey={player.playingKey}
                // Micro đang mở thì không có nút phát nào.
                onSpeak={wantsMic ? undefined : model}
                onSlow={wantsMic ? undefined : slow}
              />
            )}
          </div>
        )}
      </LessonShell>
    </>
  )
}
