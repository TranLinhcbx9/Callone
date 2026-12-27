import { MicIcon, PlayIcon, SquareIcon } from 'lucide-react'
import { useEffect, useRef, useState, type Ref } from 'react'
import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ChatBubble } from '@/modules/english/components/ChatBubble'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Situation } from '@/modules/english/content/types'
import { AcceptedList } from '@/modules/english/features/speak/components/AcceptedList'
import { formatClock } from '@/modules/english/features/speak/components/clock'
import type { Check } from '@/modules/english/features/speak/components/checkState'
import { MeaningCheck } from '@/modules/english/features/speak/components/MeaningCheck'
import { TakeBubble } from '@/modules/english/features/speak/components/TakeBubble'
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'
import type { Take } from '@/modules/english/features/speak/domain/samples'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export interface ReviewListProps {
  situation: Situation
  answers: readonly TurnAnswers[]
  takes: readonly (Take | null)[]
  ratings: readonly (boolean | null)[]
  checks: Readonly<Record<number, Check>>
  capped: ReadonlySet<number>
  withMic: boolean
  totalMs: number
  playingKey: string | null
  /** Đang phát cả chuỗi. */
  playingAll: boolean
  celebrate: boolean
  headingRef: Ref<HTMLHeadingElement>
  /** Bỏ trống khi máy không đọc được. */
  onSpeak?: (text: string, key: string) => void
  onPlayFrom: (turn: number) => void
  onPlayTake: (turn: number) => void
  onStop: () => void
  onRecord: (turn: number) => void
  onRate: (turn: number, good: boolean) => void
  onCheck: (turn: number, check: Check) => void
}

/** Lượt đang phát, đọc từ khóa 'partner-2' hoặc 'you-2'. */
const turnOfKey = (key: string | null) => {
  const match = key?.match(/^(?:partner|you)-(\d+)$/)
  return match ? Number(match[1]) : null
}

export function ReviewList(props: ReviewListProps) {
  const { situation, answers, takes, playingKey, playingAll, onSpeak } = props
  const { capped, celebrate, checks, headingRef, onCheck, onPlayFrom, onPlayTake, onRate, onRecord, onStop, ratings, totalMs, withMic } = props
  const reduced = useReducedMotion()
  const items = useRef<(HTMLLIElement | null)[]>([])
  const [openVi, setOpenVi] = useState<ReadonlySet<string>>(() => new Set())
  const playingTurn = playingAll ? turnOfKey(playingKey) : null

  useEffect(() => {
    if (playingTurn === null) return
    items.current[playingTurn]?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [playingTurn, reduced])

  const toggle = (key: string) =>
    setOpenVi((open) => {
      const next = new Set(open)
      if (!next.delete(key)) next.add(key)
      return next
    })

  return (
    <div className="flex flex-col gap-5">
      <div className="relative flex flex-col gap-2 text-center">
        <Celebration active={celebrate} />
        <h2 ref={headingRef} tabIndex={-1} className="text-headline font-semibold outline-none">
          Xong cuộc nói chuyện
        </h2>
        <Button type="button" size="lg" onClick={playingAll ? onStop : () => onPlayFrom(0)}>
          {playingAll ? <SquareIcon /> : <PlayIcon />}
          {playingAll ? 'Dừng' : 'Nghe lại cả cuộc'}
          {!playingAll && <span className="tnum opacity-80">{formatClock(totalMs)}</span>}
        </Button>
        <p className="text-caption text-muted-foreground">Tiếng nhỏ? Tăng âm lượng hoặc cắm tai nghe.</p>
      </div>

      <ol className="flex flex-col gap-6">
        {situation.turns.map((turn, index) => {
          const take = takes[index]
          const check = checks[index]
          const own = ratings[index]
          // Người học chưa tự chấm thì chọn sẵn theo kết quả so ý.
          const verdict = check?.result?.verdict
          const rating = own ?? (verdict === 'match' ? true : verdict === 'no' ? false : null)
          const key = `partner-${index}`
          return (
            <li
              key={index}
              ref={(node) => {
                items.current[index] = node
              }}
              aria-label={`Lượt ${index + 1}`}
              className={cn(
                'flex scroll-my-4 flex-col gap-3 rounded-2xl border border-transparent p-1 transition-colors duration-200',
                playingTurn === index && 'border-primary bg-primary-soft/30',
              )}
            >
              {turn.partner && (
                <ChatBubble
                  side="them"
                  name={situation.partnerName}
                  line={turn.partner}
                  showVi={openVi.has(key)}
                  onToggleVi={() => toggle(key)}
                />
              )}
              {take ? (
                <TakeBubble
                  take={take}
                  capped={capped.has(index)}
                  playing={playingKey === `you-${index}`}
                  onPlay={() => onPlayTake(index)}
                  onStop={onStop}
                />
              ) : (
                <div className="flex items-center justify-end gap-2">
                  <span className="rounded-full bg-muted px-2.5 py-1 text-caption text-muted-foreground">Câu mẫu</span>
                  <span lang="en" className="text-body">
                    {turn.reply.en}
                  </span>
                  {onSpeak && (
                    <SpeakButton
                      label="Nghe câu mẫu"
                      speaking={playingKey === `you-${index}`}
                      onClick={() => onSpeak(turn.reply.en, `you-${index}`)}
                    />
                  )}
                </div>
              )}
              <div className="flex justify-end gap-2">
                {/* Đang phát thì trang tự cuộn theo, nút dừng ở đầu trang đã khuất: cho dừng ngay tại lượt đó. */}
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-10"
                  onClick={playingTurn === index ? onStop : () => onPlayFrom(index)}
                >
                  {playingTurn === index ? <SquareIcon /> : <PlayIcon />}
                  {playingTurn === index ? 'Dừng nghe' : 'Nghe từ lượt này'}
                </Button>
                {withMic && (
                  <Button type="button" variant="outline" size="sm" className="h-10" onClick={() => onRecord(index)}>
                    <MicIcon />
                    Ghi lại
                  </Button>
                )}
              </div>
              <AcceptedList
                cue={turn.cue}
                replies={[turn.reply.en, ...(answers[index]?.accept ?? [])]}
                keyPrefix={`say-${index}`}
                playingKey={playingKey}
                onSpeak={onSpeak}
              />
              {answers[index] && (
                <MeaningCheck answers={answers[index]} value={check} onChange={(next) => onCheck(index, next)} />
              )}
              <div role="group" aria-label="Tự chấm" className="grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  variant={rating === true ? 'soft' : 'outline'}
                  aria-pressed={rating === true}
                  className={cn(rating === true && 'en-pop border-primary')}
                  onClick={() => onRate(index, true)}
                >
                  Đúng ý
                </Button>
                <Button
                  type="button"
                  variant={rating === false ? 'soft' : 'outline'}
                  aria-pressed={rating === false}
                  className={cn(rating === false && 'border-primary')}
                  onClick={() => onRate(index, false)}
                >
                  Chưa đúng ý
                </Button>
              </div>
            </li>
          )
        })}
      </ol>
      {situation.closing && (
        <ChatBubble
          side="them"
          name={situation.partnerName}
          line={situation.closing}
          showVi={openVi.has('closing')}
          onToggleVi={() => toggle('closing')}
        />
      )}
    </div>
  )
}
