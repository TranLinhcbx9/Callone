import { CheckIcon, EyeIcon, Volume2Icon } from 'lucide-react'
import { useEffect, useRef, type Ref, type RefObject } from 'react'
import '@/modules/english/motion.css'
import type { Scene, SceneLine } from '@/modules/english/features/dictation/content/types'
import { DictationField } from '@/modules/english/features/dictation/components/DictationField'
import { keepKeyboard } from '@/modules/english/features/dictation/components/keepKeyboard'
import { CheckedLine } from '@/modules/english/features/dictation/components/MarkedWords'
import { SlowToggle } from '@/modules/english/features/dictation/components/PlayControls'
import { SpeakerAvatar } from '@/modules/english/features/dictation/components/SpeakerAvatar'
import { isFull, type Grade } from '@/modules/english/features/dictation/domain/align'
import type { ScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { Button } from '@/shared/ui/button'

export interface LineItem {
  line: SceneLine
  /** Số câu trong cảnh. Lượt chép lại chỉ gồm vài câu. */
  index: number
}

export interface LineViewProps {
  cast: Scene['cast']
  items: readonly LineItem[]
  player: ScenePlayer
  /** Câu đang chép, tính trong `items`. */
  current: number
  revealed: readonly number[]
  texts: readonly string[]
  /** Dấu của lần kiểm tra gần nhất, null khi chưa kiểm. */
  grades: readonly (Grade | null)[]
  attempt: number
  hint: boolean
  blocked: boolean
  fieldRef: RefObject<HTMLTextAreaElement | null>
  onHint: () => void
  onText: (text: string) => void
  onCheck: () => void
  onGiveUp: () => void
  onNext: () => void
  onResults: () => void
  headingRef: Ref<HTMLHeadingElement>
}

export function LineView({ cast, items, player, current, revealed, texts, grades, attempt, hint, blocked, fieldRef, onHint, onText, onCheck, onGiveUp, onNext, onResults, headingRef }: LineViewProps) {
  const { line, index } = items[current]!
  const name = cast[line.who]
  const grade = grades[current] ?? null
  const full = grade !== null && isFull(grade)
  const closed = full || revealed.includes(current)
  const last = current === items.length - 1
  const text = texts[current] ?? ''
  const reduced = useReducedMotion()
  const card = useRef<HTMLDivElement>(null)
  const shown = useRef(current)

  // 'nearest' coi phần sau bàn phím iPhone là vẫn thấy được, nên sang câu mới thì cuộn thẻ lên đầu.
  useEffect(() => {
    if (shown.current === current) return
    shown.current = current
    card.current?.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' })
  }, [current, reduced])

  return (
    <div className="flex flex-col gap-3 pb-[40dvh] md:pb-0">
      <h2 ref={headingRef} tabIndex={-1} className="sr-only">
        Chép từng câu
      </h2>
      {current > 0 && (
        <ul className="flex flex-col gap-2">
          {items.slice(0, current).map((item, i) => (
            <li key={item.index} className="en-bubble flex items-start gap-2">
              <SpeakerAvatar who={item.line.who} name={cast[item.line.who]} />
              <p className="min-w-0 flex-1 pt-1 text-small">
                <span className="sr-only">{cast[item.line.who]}: </span>
                <span lang="en">{item.line.en}</span>
              </p>
              {revealed.includes(i) ? (
                <>
                  <EyeIcon className="mt-1.5 size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="sr-only">đã xem đáp án</span>
                </>
              ) : (
                <CheckIcon className="mt-1.5 size-4 shrink-0 text-positive" aria-hidden="true" />
              )}
            </li>
          ))}
        </ul>
      )}
      {/* Thẻ và ô chữ giữ nguyên qua mọi câu: đổi phần tử là bàn phím iPhone đóng. */}
      <div ref={card} className="flex scroll-mt-2 flex-col gap-3 rounded-xl border border-border bg-card p-3 shadow-xs">
        <div key={index} className="en-card-in flex items-center gap-2">
          <SpeakerAvatar who={line.who} name={name} speaking={player.playing?.index === index} />
          <p className="min-w-0 flex-1 truncate text-body font-medium">
            {name} <span className="text-muted-foreground">· câu {index + 1}</span>
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            variant="soft"
            className="flex-1"
            onClick={() => {
              player.unlock()
              player.playLine(index)
            }}
            {...keepKeyboard}
          >
            <Volume2Icon />
            Nghe
          </Button>
          <SlowToggle player={player} />
        </div>
        <DictationField
          ref={fieldRef}
          label={`Chép câu ${index + 1}, ${name} nói`}
          value={text}
          onChange={onText}
          onEnter={() => {
            if (!closed) onCheck()
            else if (last) onResults()
            else onNext()
          }}
          enterKeyHint="go"
          maxLength={200}
          rows={2}
          singleLine
          closed={closed}
          blocked={blocked}
        />
        {grade && <CheckedLine key={`${index}:${attempt}`} grade={grade} full={full} hint={hint} />}
        {closed && (
          <div className="en-rise flex flex-col gap-0.5 rounded-lg bg-muted px-3 py-2">
            <p lang="en" className="text-body font-medium">
              {line.en}
            </p>
            <p className="text-small text-muted-foreground">{line.vi}</p>
            {line.note && <p className="text-small text-muted-foreground">{line.note}</p>}
          </div>
        )}
        {closed ? (
          <Button type="button" size="lg" className="w-full" onClick={last ? onResults : onNext} data-guard="" {...keepKeyboard}>
            {last ? 'Xem kết quả' : 'Câu tiếp'}
          </Button>
        ) : (
          <>
            {grade && (
              <Button type="button" variant="outline" aria-pressed={hint} onClick={onHint} {...keepKeyboard}>
                Gợi ý chữ đầu
              </Button>
            )}
            <div className="flex gap-2">
              <Button type="button" variant="ghost" size="lg" data-guard="" onClick={onGiveUp}>
                {grade ? 'Xem đáp án' : 'Không nghe ra'}
              </Button>
              <Button type="button" size="lg" className="flex-1" disabled={!text.trim()} data-guard="" onClick={onCheck} {...keepKeyboard}>
                {grade ? 'Kiểm tra lại' : 'Kiểm tra'}
              </Button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
