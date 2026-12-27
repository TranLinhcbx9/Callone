import { CheckIcon, MicIcon, SearchXIcon } from 'lucide-react'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { useParams } from 'react-router'
import '@/modules/english/motion.css'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { ReplyOptions } from '@/modules/english/components/ReplyOptions'
import { choicesOf, type Choice } from '@/modules/english/content/reply'
import { findSituation } from '@/modules/english/content/situations'
import type { Situation } from '@/modules/english/content/types'
import { saveTalk } from '@/modules/english/data/talk'
import { seededRandom } from '@/modules/english/domain/random'
import { LessonIntro } from '@/modules/english/features/talk/components/LessonIntro'
import { RoleFooter } from '@/modules/english/features/talk/components/RoleFooter'
import { TalkChat } from '@/modules/english/features/talk/components/TalkChat'
import { TalkSummary } from '@/modules/english/features/talk/components/TalkSummary'
import { speakPaths } from '@/modules/english/features/speak/paths'
import { chatItems, nextTurn, pick, score, startTalk } from '@/modules/english/features/talk/domain/talk'
import { talkPaths } from '@/modules/english/features/talk/paths'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { PARTNER_PITCH, useSpeech } from '@/modules/english/hooks/useSpeech'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { todayIsoDate } from '@/shared/lib/date'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

/** Ba chấm trước câu của người kia. */
const TYPING_MS = 400

export function TalkLessonPage() {
  const { id = '' } = useParams()
  const situation = findSituation(id)
  useDocumentTitle(situation?.title ?? 'Hội thoại')

  if (!situation) {
    return (
      <>
        <PageHeader title="Hội thoại" backHref={talkPaths.list()} />
        <PageBody>
          <EmptyState
            icon={<SearchXIcon />}
            title="Không tìm thấy bài này"
            action={
              <ExitLink href={talkPaths.list()} variant="outline">
                Về danh sách
              </ExitLink>
            }
          />
        </PageBody>
      </>
    )
  }

  return <Lesson key={situation.id} situation={situation} />
}

type Phase = 'intro' | 'chat' | 'summary' | 'role'

function Lesson({ situation }: { situation: Situation }) {
  const [phase, setPhase] = useState<Phase>('intro')
  const [talk, setTalk] = useState(startTalk)
  const [role, setRole] = useState({ turn: 0, revealed: false })
  /** 0 là lượt đáp lời, mỗi lần đóng vai cộng 1: id bong bóng lặp lại giữa các lượt. */
  const [run, setRun] = useState(0)
  const [roleDone, setRoleDone] = useState(false)
  /** Câu của người kia đã qua ba chấm. */
  const [shownId, setShownId] = useState<string | null>(null)
  const [openVi, setOpenVi] = useState<ReadonlySet<string>>(() => new Set())
  const [seed] = useState(() => Math.floor(Math.random() * 2 ** 31))

  const { settings } = useEnglishState()
  const { supported, speakingId, speak, stop, unlock } = useSpeech()
  const reduced = useReducedMotion()
  const auto = settings.autoSpeak && supported

  const bodyRef = useRef<HTMLDivElement>(null)
  const footerRef = useRef<HTMLDivElement>(null)
  const primaryRef = useRef<HTMLButtonElement>(null)
  const headingRef = useRef<HTMLHeadingElement>(null)
  const autoSpoken = useRef('')

  const total = situation.turns.length
  const chatting = phase === 'chat' || phase === 'role'
  const index = phase === 'role' ? role.turn : talk.turn
  const answered = phase === 'role' ? role.revealed : talk.solved
  const current = situation.turns[index]!
  const items = chatting ? chatItems(situation, index, answered) : []
  const partner = items.findLast((item) => item.side === 'them')
  const typingId = phase === 'chat' && !reduced && partner && partner.id !== shownId ? partner.id : null
  const choices = useMemo(
    () => choicesOf(situation.turns[talk.turn]!, seededRandom(seed + talk.turn)),
    [situation, seed, talk.turn],
  )

  const ignoreTap = useTapGuard(`${phase}:${talk.turn}:${talk.solved}:${role.turn}:${role.revealed}`)
  // Chặn ở pha capture: cả nút lẫn liên kết trong khu chân đều không nhận cú chạm sớm.
  const dropEarlyTap = (event: MouseEvent) => {
    if (!ignoreTap(event)) return
    event.preventDefault()
    event.stopPropagation()
  }

  useEffect(() => {
    if (!typingId) return
    const timer = window.setTimeout(() => setShownId(typingId), TYPING_MS)
    return () => window.clearTimeout(timer)
  }, [typingId])

  const partnerId = partner?.id
  const partnerText = partner?.line.en
  useEffect(() => {
    if (!auto || !chatting || answered || !partnerId || !partnerText || partnerId === typingId) return
    const key = `${run}:${partnerId}`
    if (autoSpoken.current === key) return
    autoSpoken.current = key
    speak(partnerText, { id: partnerId, pitch: PARTNER_PITCH })
  }, [auto, chatting, answered, partnerId, partnerText, typingId, run, speak])

  useEffect(() => {
    if (phase === 'intro') return
    const target = phase === 'summary' ? headingRef : answered ? primaryRef : footerRef
    target.current?.focus({ preventScroll: true })
  }, [phase, talk.turn, role.turn, answered])

  useLayoutEffect(() => {
    const body = bodyRef.current
    if (!chatting || !body) return
    body.scrollTo({ top: body.scrollHeight, behavior: reduced ? 'auto' : 'smooth' })
  }, [chatting, phase, reduced, items.length, typingId, talk.solved, talk.wrongPicked.length, role.revealed])

  /** Đọc câu đáp; ở lượt cuối thì đọc tiếp câu kết. */
  const sayReply = (turn: number) => {
    if (!auto) return
    const { closing } = situation
    speak(situation.turns[turn]!.reply.en, {
      id: `you-${turn}`,
      onEnd:
        closing && turn === total - 1
          ? () => speak(closing.en, { id: 'closing', pitch: PARTNER_PITCH })
          : undefined,
    })
  }

  const choose = (choice: Choice) => {
    const next = pick(talk, choice)
    if (next === talk) return
    setTalk(next)
    // Trả lời khi còn ba chấm thì câu đang chờ hiện ra ngay. Câu kết vẫn có ba chấm của nó.
    if (partner) setShownId(partner.id)
    if (!next.solved) return
    // Lưu ngay khi đúng lượt cuối: thoát sau đó vẫn tính.
    if (talk.turn === total - 1) {
      const today = todayIsoDate()
      saveTalk(situation.id, score(next).correct, total, today)
      englishStore.recordDay(today)
    }
    sayReply(talk.turn)
  }

  const advance = () => {
    stop()
    if (talk.turn === total - 1) setPhase('summary')
    else setTalk(nextTurn(talk))
  }

  const startRole = () => {
    stop()
    unlock()
    setRun(run + 1)
    setRole({ turn: 0, revealed: false })
    setOpenVi(new Set())
    setPhase('role')
  }

  const endRole = (finished: boolean) => {
    stop()
    if (finished) setRoleDone(true)
    setPhase('summary')
  }

  const toggleVi = (id: string) =>
    setOpenVi((open) => {
      const next = new Set(open)
      if (!next.delete(id)) next.add(id)
      return next
    })

  const answerArea = { ref: footerRef, role: 'group', 'aria-label': 'Khu trả lời', tabIndex: -1, className: 'outline-none' }

  const chat = chatting && (
    <TalkChat
      situation={situation}
      items={items}
      typingId={typingId}
      openVi={openVi}
      onToggleVi={toggleVi}
      onSpeak={
        supported
          ? (item) => speak(item.line.en, { id: item.id, pitch: item.side === 'them' ? PARTNER_PITCH : 1 })
          : undefined
      }
      speakingId={speakingId}
      opensFirst={!situation.turns[0]!.partner}
      popId={answered ? `you-${index}` : null}
      onTap={() => {
        if (typingId) setShownId(typingId)
      }}
    />
  )

  const shell = { title: situation.title, backHref: talkPaths.list() }
  const progress = { subtitle: `${index + 1}/${total}`, done: index + (answered ? 1 : 0), total, bodyRef }
  const { correct, total: scored } = score(talk)

  return (
    <>
      {/* Lời báo của ReplyOptions mất theo nó khi "Tiếp tục" thay chỗ, nên báo ở đây. */}
      <p role="status" className="sr-only">
        {phase === 'chat' && talk.solved ? 'Đúng' : ''}
      </p>

      {phase === 'intro' && (
        <LessonShell
          key={phase}
          {...shell}
          footer={
            <div onClickCapture={dropEarlyTap}>
              <Button
                type="button"
                size="lg"
                className="w-full"
                onClick={() => {
                  unlock()
                  setPhase('chat')
                }}
              >
                Bắt đầu
              </Button>
            </div>
          }
        >
          <LessonIntro situation={situation} />
        </LessonShell>
      )}

      {phase === 'chat' && (
        <LessonShell
          key={phase}
          {...shell}
          {...progress}
          footer={
            <div {...answerArea} onClickCapture={dropEarlyTap}>
              {talk.solved ? (
                <div className="flex flex-col gap-3">
                  <p aria-hidden="true" className="en-pop flex items-center justify-center gap-2 text-positive">
                    <span className="flex size-8 items-center justify-center rounded-full bg-positive-soft">
                      <CheckIcon className="size-5" />
                    </span>
                    <span className="text-body font-semibold">Đúng rồi</span>
                  </p>
                  <Button ref={primaryRef} type="button" size="lg" className="w-full" onClick={advance}>
                    Tiếp tục
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col gap-2">
                  <p className="text-small text-muted-foreground">
                    Bạn muốn: <span className="font-medium text-foreground">{current.cue}</span>
                  </p>
                  {/* key: hai lượt có thể chung câu, không được giữ trạng thái của lượt trước. */}
                  <ReplyOptions key={talk.turn} choices={choices} wrongPicked={talk.wrongPicked} solved={false} onPick={choose} />
                </div>
              )}
            </div>
          }
        >
          {chat}
        </LessonShell>
      )}

      {phase === 'summary' && (
        <LessonShell
          key={phase}
          {...shell}
          footer={
            <div className="flex flex-col gap-2" onClickCapture={dropEarlyTap}>
              <Button size="lg" className="w-full" asChild>
                <AppLink href={speakPaths.talk(situation.id)}>
                  <MicIcon />
                  Nói chuyện với máy
                </AppLink>
              </Button>
              <div className="flex gap-2">
                <ExitLink href={talkPaths.list()} variant="outline" className="flex-1">
                  Về danh sách
                </ExitLink>
                <Button type="button" size="lg" variant="outline" className="flex-1" onClick={startRole}>
                  {roleDone ? 'Đóng vai lại' : 'Đóng vai'}
                </Button>
              </div>
            </div>
          }
        >
          <TalkSummary
            correct={correct}
            total={scored}
            celebrate={run === 0 && correct / scored >= 0.8}
            phrases={situation.phrases}
            tip={situation.tip}
            speakingId={speakingId}
            onSpeak={supported ? (phrase) => speak(phrase.en, { id: phrase.id }) : undefined}
            headingRef={headingRef}
          />
        </LessonShell>
      )}

      {phase === 'role' && (
        <LessonShell
          key={phase}
          {...shell}
          {...progress}
          footer={
            <div {...answerArea} onClickCapture={dropEarlyTap}>
              <RoleFooter
                meaning={current.reply.vi}
                revealed={role.revealed}
                onReveal={() => {
                  setRole({ ...role, revealed: true })
                  sayReply(role.turn)
                }}
                onNext={() => {
                  if (role.turn === total - 1) endRole(true)
                  else {
                    stop()
                    setRole({ turn: role.turn + 1, revealed: false })
                  }
                }}
                onSkip={() => endRole(false)}
                primaryRef={primaryRef}
              />
            </div>
          }
        >
          {chat}
        </LessonShell>
      )}
    </>
  )
}
