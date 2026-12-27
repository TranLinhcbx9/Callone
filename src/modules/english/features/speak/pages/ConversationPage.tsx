import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useParams } from 'react-router'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { findSituation } from '@/modules/english/content/situations'
import type { Situation } from '@/modules/english/content/types'
import { createRecorder, isCancelled, micProblemOf } from '@/modules/english/features/speak/audio/recorder'
import { CheckPanel } from '@/modules/english/features/speak/components/CheckPanel'
import { IntroScreen } from '@/modules/english/features/speak/components/IntroScreen'
import { EMPTY_CHECK, type Check } from '@/modules/english/features/speak/components/checkState'
import { MicFooter } from '@/modules/english/features/speak/components/MicFooter'
import { PartnerFooter } from '@/modules/english/features/speak/components/PartnerFooter'
import { ProblemFooter } from '@/modules/english/features/speak/components/ProblemFooter'
import { ReviewList } from '@/modules/english/features/speak/components/ReviewList'
import { TurnHistory } from '@/modules/english/features/speak/components/TurnHistory'
import { ANSWERS } from '@/modules/english/features/speak/content'
import { setAutoEnd, setHearing, setStepwise, speakSlice } from '@/modules/english/features/speak/data/speak'
import { durationMs, playlistOf, type PlayItem } from '@/modules/english/features/speak/domain/playlist'
import { normalizePeak, trimSilence, type Take } from '@/modules/english/features/speak/domain/samples'
import { useCapture } from '@/modules/english/features/speak/hooks/useCapture'
import { useConversation } from '@/modules/english/features/speak/hooks/useConversation'
import { usePageHidden } from '@/modules/english/features/speak/hooks/usePageHidden'
import { usePlayer, type PlayUnit } from '@/modules/english/features/speak/hooks/usePlayer'
import { UnknownLesson } from '@/modules/english/features/speak/pages/UnknownLesson'
import { createTranscriber, hearingMode, type Transcriber } from '@/modules/english/features/speak/recognition/transcriber'
import { judgeHeard } from '@/modules/english/features/speak/recognition/verdict'
import { speakPaths } from '@/modules/english/features/speak/paths'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { PARTNER_PITCH, useSpeech } from '@/modules/english/hooks/useSpeech'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { useWakeLock } from '@/modules/english/hooks/useWakeLock'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'

/** Nhịp nghỉ giữa lúc máy im và lúc mở micro, để tiếng máy không lọt vào bản ghi. */
const OPEN_DELAY_MS = 250

export function ConversationPage() {
  const { id = '' } = useParams()
  const situation = findSituation(id)
  useDocumentTitle(situation?.title ?? 'Luyện nói')
  return situation ? <Conversation key={situation.id} situation={situation} /> : <UnknownLesson />
}

function Conversation({ situation }: { situation: Situation }) {
  const { turns, closing } = situation
  const total = turns.length
  const answers = ANSWERS[situation.id]!

  const data = useSlice(speakSlice)
  const { state, send, stateRef } = useConversation(situation, data.stepwise)
  const { phase, attempt, withMic, returnTo } = state
  const kind = phase.kind
  const turn = 'turn' in phase ? phase.turn : kind === 'closing' ? total : 0
  /** Lượt để lấy lời thoại: ở câu kết thì `turn` đã vượt cuối. */
  const current = turns[Math.min(turn, total - 1)]!

  const [recorder] = useState(() => createRecorder())
  useEffect(() => () => recorder.dispose(), [recorder])
  const speech = useSpeech()
  const { supported, speak, stop, unlock } = speech
  const player = usePlayer(speech, recorder)

  const [takes, setTakes] = useState<readonly (Take | null)[]>(() => Array<Take | null>(total).fill(null))
  const [checks, setChecks] = useState<Readonly<Record<number, Check>>>({})
  const [capped, setCapped] = useState<ReadonlySet<number>>(() => new Set())
  const [openVi, setOpenVi] = useState<ReadonlySet<string>>(() => new Set())
  const [modelTurn, setModelTurn] = useState<number | null>(null)
  /** `attempt` ngay sau khi một lượt ghi xong: chỉ báo "Đã ghi xong" đúng lúc đó. */
  const [recordedAt, setRecordedAt] = useState(-1)
  const [celebrate, setCelebrate] = useState(true)
  const openedTurns = useRef(new Set<number>())
  const captureAttempt = useRef(0)

  const bodyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const doneRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)

  const [hearing] = useState(hearingMode)
  const transcriber = useRef<Transcriber | null>(null)
  const latestSaid = useRef(() => {})
  /** Lần nói mới nhất của từng lượt: chữ về muộn của lần cũ thì bỏ. */
  const spokenRuns = useRef<Record<number, number>>({})

  /** Gọi trước khi đổi trạng thái, để effect không hủy lượt nghe đang chờ kết quả. */
  const takeHeard = (at: number) => {
    const heard = transcriber.current
    transcriber.current = null
    const run = (spokenRuns.current[at] ?? 0) + 1
    spokenRuns.current[at] = run
    void heard?.finish().then((texts) => {
      const text = texts[0]
      if (!text || spokenRuns.current[at] !== run) return
      const result = judgeHeard(texts, answers[at]!)
      setChecks((all) => (all[at]?.text ? all : { ...all, [at]: { open: true, text, result, heard: true } }))
    })
  }

  const capture = useCapture({
    recorder,
    autoEnd: data.autoEnd,
    onFirstFrame: () => send({ type: 'firstFrame', attempt: captureAttempt.current }),
    onDone: (take, wasCapped) => {
      if (!take) {
        send({ type: 'silent', attempt: captureAttempt.current })
        return
      }
      const at = turn
      takeHeard(at)
      const { prev, next } = send({ type: 'recorded', attempt: captureAttempt.current })
      if (next === prev) return
      const kept = normalizePeak(trimSilence(take))
      setTakes((list) => list.map((item, index) => (index === at ? kept : item)))
      setChecks(({ [at]: _old, ...rest }) => rest)
      setCapped((set) => {
        const copy = new Set(set)
        if (wasCapped) copy.add(at)
        else copy.delete(at)
        return copy
      })
      setRecordedAt(next.attempt)
    },
    onLost: (reason) => send({ type: 'lost', attempt: captureAttempt.current, reason }),
  })
  const { start: startCapture, abort: abortCapture } = capture

  // Nghe ra chữ chỉ chạy trong lúc người học nói; đổi trạng thái hay rời trang là tắt.
  const listening = data.hearing && kind === 'recording' && (hearing === 'both' || (hearing === 'alone' && !withMic))
  useEffect(() => {
    if (!listening) return
    const mine = createTranscriber({
      continuous: withMic,
      // Không ghi âm thì chính trình duyệt báo lúc nói xong.
      onStopped: withMic ? undefined : () => latestSaid.current(),
    })
    transcriber.current = mine
    return () => {
      if (transcriber.current !== mine) return
      transcriber.current = null
      mine.abort()
    }
  }, [listening, withMic, attempt])

  // Micro mở theo trạng thái: rời opening/recording (hoặc gỡ trang) là đóng, trước mọi effect phát tiếng.
  const wantsMic = withMic && (kind === 'opening' || kind === 'recording')
  const opensFirst = !current.partner
  useEffect(() => {
    if (!wantsMic) return
    captureAttempt.current = attempt
    const first = !openedTurns.current.has(turn)
    openedTurns.current.add(turn)
    // Lượt mở lời đầu tiên không có tiếng máy nào trước đó nên khỏi chờ.
    startCapture(opensFirst && first ? 0 : OPEN_DELAY_MS)
    return abortCapture
  }, [attempt, wantsMic, turn, opensFirst, startCapture, abortCapture])

  const partnerLine = kind === 'partner' ? current.partner?.en : kind === 'closing' ? closing?.en : undefined
  const doneType = kind === 'closing' ? 'closingDone' : 'partnerDone'
  useEffect(() => {
    // Máy không đọc được thì speak "xong" ngay: để người học tự bấm.
    if (partnerLine === undefined || !supported) return
    speak(partnerLine, {
      pitch: PARTNER_PITCH,
      onEnd: () => {
        // Hết giờ dự phòng mà máy còn đọc: cắt trước khi mở micro.
        stop()
        send({ type: doneType, attempt })
      },
    })
    return stop
  }, [attempt, partnerLine, doneType, supported, speak, stop, send])

  const hide = useCallback(() => {
    abortCapture()
    stop()
    player.stop()
    send({ type: 'hidden' })
  }, [abortCapture, stop, player, send])
  usePageHidden(hide)

  useWakeLock((kind !== 'intro' && kind !== 'review' && kind !== 'paused') || player.sequence)

  useEffect(() => {
    const target =
      kind === 'recording'
        ? doneRef
        : kind === 'partner' || kind === 'check'
          ? footerRef
          : kind === 'silent' || kind === 'problem' || kind === 'paused'
            ? primaryRef
            : kind === 'review'
              ? headingRef
              : null
    target?.current?.focus({ preventScroll: true })
  }, [kind, turn, attempt])

  const screen =
    kind === 'intro' || kind === 'asking'
      ? 'intro'
      : kind === 'review'
        ? 'review'
        : returnTo
          ? 'retake'
          : kind === 'check'
            ? 'check'
            : 'chat'

  useLayoutEffect(() => {
    const body = bodyRef.current
    if (screen === 'chat' && body) body.scrollTop = body.scrollHeight
  }, [screen, kind, turn, openVi])

  const ignoreTap = useTapGuard(`${kind}:${turn}:${attempt}`)
  // Chặn ở pha capture: cả nút lẫn liên kết trong khu chân đều không nhận cú chạm sớm.
  const dropEarlyTap = (event: MouseEvent) => {
    if (!ignoreTap(event)) return
    event.preventDefault()
    event.stopPropagation()
  }

  const ask = (mine: number) => {
    recorder.ask().then(
      () => {
        const { prev, next } = send({ type: 'granted', attempt: mine })
        // Được phép lúc trang đang ẩn: không nói gì, chờ người học quay lại.
        if (next !== prev && document.visibilityState === 'hidden') hide()
      },
      (error: unknown) => {
        if (!isCancelled(error)) send({ type: 'denied', attempt: mine, problem: micProblemOf(error) })
      },
    )
  }

  /** Làm ngay trong cú chạm: iPhone chỉ cho đọc và mở âm thanh khi còn trong đó. */
  const wake = () => {
    stop()
    player.stop()
    unlock()
    recorder.prepare()
  }

  const begin = () => {
    wake()
    const { next } = send({ type: 'start', stepwise: data.stepwise })
    if (next.phase.kind === 'asking') ask(next.attempt)
  }

  const retry = () => {
    wake()
    const { next } = send({ type: 'retry' })
    if (next.phase.kind === 'asking') ask(next.attempt)
  }

  const noMic = () => {
    abortCapture()
    const now = stateRef.current.phase.kind
    if (now === 'asking') recorder.cancelOpen()
    // Đang ở câu của máy thì để máy đọc tiếp.
    if (now === 'check') player.stop()
    if (now === 'intro') {
      stop()
      unlock()
    }
    send({ type: 'noMic', stepwise: data.stepwise })
  }

  /** Nói xong ở chế độ không ghi âm. */
  const said = () => {
    const at = turn
    takeHeard(at)
    setChecks(({ [at]: _old, ...rest }) => rest)
    send({ type: 'recorded', attempt })
  }
  useEffect(() => {
    latestSaid.current = said
  })

  const act = (type: 'retake' | 'previous' | 'replayPartner' | 'skip' | 'backToReview') => {
    abortCapture()
    stop()
    player.stop()
    send({ type })
  }

  const restart = () => {
    player.stop()
    send({ type: 'restart' })
    setTakes(Array<Take | null>(total).fill(null))
    setChecks({})
    for (const at of turns.keys()) spokenRuns.current[at] = (spokenRuns.current[at] ?? 0) + 1
    setCapped(new Set())
    setOpenVi(new Set())
    setModelTurn(null)
    setCelebrate(true)
    openedTurns.current.clear()
  }

  const toggleVi = (key: string) =>
    setOpenVi((open) => {
      const next = new Set(open)
      if (!next.delete(key)) next.add(key)
      return next
    })

  const items = useMemo(() => playlistOf(situation, (at) => Boolean(takes[at])), [situation, takes])
  const unitOf = (item: PlayItem): PlayUnit =>
    item.source === 'take'
      ? { key: item.key, take: takes[item.turn]! }
      : { key: item.key, text: item.text, pitch: item.who === 'you' ? 1 : PARTNER_PITCH }
  const speakText = supported
    ? (text: string, key: string) => {
        unlock()
        player.play([{ key, text }])
      }
    : undefined
  const playTake = (at: number) => {
    const take = takes[at]
    if (take) player.play([{ key: `you-${at}`, take }])
  }
  const setCheck = (at: number) => (check: Check) => setChecks((all) => ({ ...all, [at]: check }))

  const status =
    kind === 'opening' || (kind === 'recording' && !withMic)
      ? `Tới lượt bạn, ý cần nói: ${current.cue}`
      : kind === 'recording'
        ? ''
        : kind === 'partner' && !supported
          ? (current.partner?.en ?? '')
          : recordedAt === attempt
            ? 'Đã ghi xong'
            : ''

  const inTurn = screen === 'chat' || screen === 'check' || screen === 'retake'
  const shell = {
    title: situation.title,
    backHref: speakPaths.list(),
    bodyRef,
    ...(inTurn
      ? { done: Math.min(turn, total), total, subtitle: `${Math.min(turn, total - 1) + 1}/${total}` }
      : undefined),
  }

  const check = checks[turn]
  const verdict = check?.result?.verdict
  const back = returnTo && (
    <Button type="button" variant="ghost" onClick={() => act('backToReview')}>
      Về màn nghe lại
    </Button>
  )
  const muteButton = withMic && (
    <Button type="button" variant="ghost" onClick={noMic}>
      Không ghi âm
    </Button>
  )

  const footer = () => {
    switch (phase.kind) {
      case 'intro':
        return (
          <div className="flex flex-col gap-2">
            <Button type="button" size="lg" onClick={begin}>
              Bắt đầu nói chuyện
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" variant="outline" onClick={noMic}>
                Không ghi âm
              </Button>
              <Button variant="outline" asChild>
                <AppLink href={speakPaths.lines(situation.id)}>Từng câu</AppLink>
              </Button>
            </div>
          </div>
        )
      case 'asking':
        return (
          <div className="flex flex-col gap-2 text-center">
            <p className="py-2 text-body">Đang chờ bạn cho phép micro</p>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                recorder.cancelOpen()
                send({ type: 'cancelAsk' })
              }}
            >
              Hủy
            </Button>
            <Button type="button" variant="ghost" onClick={noMic}>
              Không ghi âm
            </Button>
          </div>
        )
      case 'partner':
        return (
          <PartnerFooter
            name={situation.partnerName}
            speaking={supported}
            onPrevious={turn > 0 ? () => act('previous') : undefined}
            onNext={() => {
              stop()
              send({ type: 'partnerDone', attempt })
            }}
            onNoMic={withMic ? noMic : undefined}
          />
        )
      case 'closing':
        return (
          <PartnerFooter
            closing
            name={situation.partnerName}
            speaking={supported}
            onPrevious={() => act('previous')}
            onNext={() => send({ type: 'closingDone', attempt })}
            onNoMic={withMic ? noMic : undefined}
          />
        )
      case 'opening':
      case 'recording':
        return (
          <MicFooter
            key={turn}
            cue={current.cue}
            opening={phase.kind === 'opening'}
            withMic={withMic}
            meterRef={capture.meterRef}
            doneRef={doneRef}
            seconds={capture.seconds}
            nudge={capture.nudge}
            noisy={capture.noisy}
            started={capture.started}
            model={modelTurn === turn ? current.reply.en : null}
            onDone={() => {
              if (withMic) capture.finish()
              else said()
            }}
            onReplay={!returnTo && current.partner ? () => act('replayPartner') : undefined}
            onRetake={() => act('retake')}
            onShowModel={() => setModelTurn(turn)}
            onSkip={returnTo ? undefined : () => act('skip')}
            onBack={returnTo ? () => act('backToReview') : undefined}
            onNoMic={noMic}
          />
        )
      case 'silent':
        return (
          <ProblemFooter kind="silent" primaryRef={primaryRef} onPrimary={() => act('retake')}>
            {back || (
              <Button type="button" variant="ghost" onClick={() => act('skip')}>
                Bỏ qua lượt
              </Button>
            )}
            {muteButton}
          </ProblemFooter>
        )
      case 'problem':
        return (
          <ProblemFooter kind={phase.problem} primaryRef={primaryRef} onPrimary={retry}>
            <Button type="button" variant="outline" onClick={noMic}>
              Luyện không ghi âm
            </Button>
            {back}
          </ProblemFooter>
        )
      case 'paused':
        return (
          <ProblemFooter
            kind="paused"
            primaryRef={primaryRef}
            onPrimary={() => {
              wake()
              send({ type: 'resume' })
            }}
          >
            {muteButton}
            {back}
          </ProblemFooter>
        )
      case 'check': {
        const rate = (good: boolean) => {
          player.stop()
          send({ type: 'rate', turn, good })
        }
        return (
          <div className="flex flex-col gap-2">
            <Button type="button" variant="outline" onClick={() => act('retake')}>
              Nói lại
            </Button>
            <div className="grid grid-cols-2 gap-2">
              <Button type="button" size="lg" variant={verdict === 'no' ? 'default' : 'outline'} onClick={() => rate(false)}>
                Chưa đúng ý
              </Button>
              <Button
                type="button"
                size="lg"
                variant={verdict === undefined || verdict === 'match' ? 'default' : 'outline'}
                className={verdict === 'match' ? 'en-pop' : undefined}
                onClick={() => rate(true)}
              >
                Đúng ý
              </Button>
            </div>
            {muteButton}
          </div>
        )
      }
      case 'review':
        return (
          <div className="grid grid-cols-2 gap-2">
            <Button type="button" size="lg" variant="outline" onClick={restart}>
              Nói lại từ đầu
            </Button>
            <ExitLink href={speakPaths.list()} variant="outline">
              Bài khác
            </ExitLink>
          </div>
        )
    }
  }

  const take = takes[turn]

  return (
    <>
      <p role="status" className="sr-only">
        {status}
      </p>
      <LessonShell
        key={screen}
        {...shell}
        footer={
          <div
            ref={footerRef}
            role="group"
            aria-label="Khu trả lời"
            tabIndex={-1}
            className="outline-none"
            onClickCapture={dropEarlyTap}
          >
            {footer()}
          </div>
        }
      >
        {screen === 'intro' && (
          <IntroScreen
            situation={situation}
            stepwise={data.stepwise}
            onStepwise={setStepwise}
            autoEnd={data.autoEnd}
            onAutoEnd={setAutoEnd}
            hearingMode={hearing}
            hearing={data.hearing}
            onHearing={setHearing}
          />
        )}
        {screen === 'chat' && (
          <TurnHistory
            situation={situation}
            answers={answers}
            current={turn}
            results={state.results}
            takes={takes}
            capped={capped}
            checks={checks}
            flow={!state.stepwise}
            openVi={openVi}
            onToggleVi={toggleVi}
          />
        )}
        {screen === 'retake' && (
          <div className="flex flex-1 flex-col justify-center gap-3 text-center">
            <p className="text-small text-muted-foreground">Ghi lại lượt {turn + 1}</p>
            {current.partner && (
              <p lang="en" className="text-title">
                {current.partner.en}
              </p>
            )}
          </div>
        )}
        {screen === 'check' && (
          <CheckPanel
            key={turn}
            take={
              state.results[turn] === 'recorded' && take
                ? {
                    take,
                    capped: capped.has(turn),
                    playing: player.playingKey === `you-${turn}`,
                    onPlay: () => playTake(turn),
                    onStop: player.stop,
                  }
                : null
            }
            list={{
              cue: current.cue,
              replies: [current.reply.en, ...answers[turn]!.accept],
              keyPrefix: `say-${turn}`,
              playingKey: player.playingKey,
              onSpeak: speakText,
            }}
            check={{ answers: answers[turn]!, value: check ?? EMPTY_CHECK, onChange: setCheck(turn) }}
          />
        )}
        {screen === 'review' && (
          <ReviewList
            situation={situation}
            answers={answers}
            takes={takes}
            ratings={state.ratings}
            checks={checks}
            capped={capped}
            withMic={withMic}
            totalMs={durationMs(items, (at) => takes[at]!.ms)}
            playingKey={player.playingKey}
            playingAll={player.sequence}
            celebrate={celebrate}
            headingRef={headingRef}
            onSpeak={speakText}
            onPlayFrom={(at) => {
              unlock()
              player.play(items.slice(items.findIndex((item) => item.turn === at)).map(unitOf))
            }}
            onPlayTake={playTake}
            onStop={player.stop}
            onRecord={(at) => {
              wake()
              setCelebrate(false)
              send({ type: 'reRecord', turn: at })
            }}
            onRate={(at, good) => send({ type: 'rate', turn: at, good })}
            onCheck={(at, next) => setCheck(at)(next)}
          />
        )}
      </LessonShell>
    </>
  )
}
