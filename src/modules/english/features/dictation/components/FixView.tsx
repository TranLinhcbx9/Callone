import { CheckIcon, Volume2Icon } from 'lucide-react'
import { useRef, type Ref } from 'react'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { DictationField } from '@/modules/english/features/dictation/components/DictationField'
import { keepKeyboard } from '@/modules/english/features/dictation/components/keepKeyboard'
import { CheckedLine } from '@/modules/english/features/dictation/components/MarkedWords'
import { SlowToggle } from '@/modules/english/features/dictation/components/PlayControls'
import { SpeakerAvatar } from '@/modules/english/features/dictation/components/SpeakerAvatar'
import { isFull, markSummary, sumGrades, type Grade } from '@/modules/english/features/dictation/domain/align'
import type { ScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { Button } from '@/shared/ui/button'

export interface FixViewProps {
  scene: Scene
  player: ScenePlayer
  texts: readonly string[]
  /** Dấu của lần chấm gần nhất, theo câu: không đổi khi đang gõ. */
  grades: readonly Grade[]
  attempt: number
  hint: boolean
  blocked: boolean
  onHint: () => void
  onText: (index: number, text: string) => void
  onCheck: () => void
  onReveal: () => void
  headingRef: Ref<HTMLHeadingElement>
}

/** Sau lần chấm đầu: mỗi câu chưa trọn một ô ngắn, câu trọn thu lại một dòng và khóa. */
export function FixView({ scene, player, texts, grades, attempt, hint, blocked, onHint, onText, onCheck, onReveal, headingRef }: FixViewProps) {
  const fields = useRef<(HTMLTextAreaElement | null)[]>([])
  const open = grades.flatMap((grade, i) => (isFull(grade) ? [] : [i]))
  const total = sumGrades(grades)

  return (
    <div className="en-card-in flex flex-col gap-3 pb-[40dvh] md:pb-0">
      <div className="flex items-center justify-between gap-2">
        <h2 ref={headingRef} tabIndex={-1} className="text-body font-semibold outline-none">
          <span className="tnum">{total.percent}%</span> · {markSummary(total.marks)}
        </h2>
        <SlowToggle player={player} />
      </div>
      <ul className="flex flex-col gap-3">
        {scene.lines.map((line, i) => {
          const name = scene.cast[line.who]
          if (isFull(grades[i]!)) {
            return (
              <li key={i} className="flex items-start gap-2">
                <SpeakerAvatar who={line.who} name={name} speaking={player.playing?.index === i} />
                <p className="min-w-0 flex-1 pt-1 text-small">
                  <span className="sr-only">{name}, câu đúng: </span>
                  <span lang="en">{line.en}</span>
                </p>
                <CheckIcon className="mt-1.5 size-4 shrink-0 text-positive" aria-hidden="true" />
              </li>
            )
          }
          const last = i === open.at(-1)
          return (
            <li key={i} className="flex flex-col gap-2 rounded-xl border border-border bg-card p-3">
              <div className="flex items-center gap-2">
                <SpeakerAvatar who={line.who} name={name} speaking={player.playing?.index === i} />
                <p className="min-w-0 flex-1 truncate text-small font-medium">
                  {name} · câu {i + 1}
                </p>
                <Button
                  type="button"
                  variant="soft"
                  size="icon"
                  aria-label={`Nghe câu ${i + 1}`}
                  onClick={() => {
                    player.unlock()
                    player.playLine(i)
                  }}
                  {...keepKeyboard}
                >
                  <Volume2Icon />
                </Button>
              </div>
              <CheckedLine key={attempt} grade={grades[i]!} full={false} hint={hint} />
              <DictationField
                ref={(element) => {
                  fields.current[i] = element
                }}
                label={`Chép câu ${i + 1}, ${name} nói`}
                value={texts[i] ?? ''}
                onChange={(text) => onText(i, text)}
                onEnter={() => {
                  const next = open.find((index) => index > i)
                  if (next === undefined) onCheck()
                  else fields.current[next]?.focus()
                }}
                enterKeyHint={last ? 'go' : 'next'}
                maxLength={200}
                rows={2}
                singleLine
                blocked={blocked}
              />
            </li>
          )
        })}
      </ul>
      <div className="flex gap-2">
        <Button type="button" variant="outline" className="flex-1" aria-pressed={hint} onClick={onHint} {...keepKeyboard}>
          Gợi ý chữ đầu
        </Button>
        <Button type="button" variant="ghost" className="flex-1" onClick={onReveal}>
          Xem đáp án
        </Button>
      </div>
      <Button type="button" size="lg" className="w-full" data-guard="" onClick={onCheck}>
        Chấm lại
      </Button>
    </div>
  )
}
