import { Volume2Icon } from 'lucide-react'
import { useEffect, useRef, useState, type Ref } from 'react'
import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { MarkedWords } from '@/modules/english/features/dictation/components/MarkedWords'
import { PlayAllButton, VolumeHint } from '@/modules/english/features/dictation/components/PlayControls'
import { SpeakerAvatar } from '@/modules/english/features/dictation/components/SpeakerAvatar'
import { isFull, type Grade } from '@/modules/english/features/dictation/domain/align'
import type { ScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

export interface ResultViewProps {
  scene: Scene
  player: ScenePlayer
  /** null: chưa chấm lần nào, không có điểm. */
  first: number | null
  final: number | null
  /** Theo câu: null là người học chưa chép câu đó. */
  grades: readonly (Grade | null)[]
  headingRef: Ref<HTMLHeadingElement>
}

export function ResultView({ scene, player, first, final, grades, headingRef }: ResultViewProps) {
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set())
  const rows = useRef<(HTMLLIElement | null)[]>([])
  const reduced = useReducedMotion()
  const current = player.playing?.index

  useEffect(() => {
    if (current !== undefined) rows.current[current]?.scrollIntoView({ block: 'nearest', behavior: reduced ? 'auto' : 'smooth' })
  }, [current, reduced])

  const toggle = (index: number) =>
    setOpen((old) => {
      const next = new Set(old)
      if (!next.delete(index)) next.add(index)
      return next
    })

  return (
    <div className="en-card-in flex flex-col gap-4">
      <h2 ref={headingRef} tabIndex={-1} className="text-center text-title font-semibold outline-none">
        Kết quả
      </h2>
      {first !== null && (
        <div className="flex flex-col items-center gap-2">
          <div className="relative">
            <ProgressRing value={first} max={100} size={128}>
              <span className="tnum text-headline font-semibold">{first}%</span>
            </ProgressRing>
            <Celebration active={first >= 80} />
          </div>
          <p className="tnum text-body">
            Lần đầu {first}%, sau khi sửa {final}%
          </p>
        </div>
      )}
      <PlayAllButton player={player} className="self-center" />
      <VolumeHint />
      <ul className="flex flex-col gap-2">
        {scene.lines.map((line, i) => {
          const name = scene.cast[line.who]
          const grade = grades[i] ?? null
          return (
            <li
              key={i}
              ref={(element) => {
                rows.current[i] = element
              }}
              aria-current={current === i || undefined}
              className={cn(
                'flex items-start gap-2 rounded-xl border p-3 transition-colors duration-200',
                current === i ? 'border-primary bg-primary-soft' : 'border-border bg-card',
              )}
            >
              <SpeakerAvatar who={line.who} name={name} speaking={current === i} />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-small text-muted-foreground">{name}</p>
                <p lang="en" className="text-body">
                  {line.en}
                </p>
                {!grade ? (
                  <p className="text-small text-muted-foreground">Bạn chưa chép câu này</p>
                ) : (
                  !isFull(grade) && (
                    <div className="flex flex-col gap-0.5">
                      <p className="text-small text-muted-foreground">Bạn gõ:</p>
                      <MarkedWords marks={grade.marks} />
                    </div>
                  )
                )}
                <Button type="button" variant="ghost" className="-ml-4 self-start" aria-expanded={open.has(i)} onClick={() => toggle(i)}>
                  Nghĩa
                </Button>
                {open.has(i) && (
                  <div className="en-rise flex flex-col gap-0.5">
                    <p className="text-small">{line.vi}</p>
                    {line.note && <p className="text-small text-muted-foreground">{line.note}</p>}
                  </div>
                )}
              </div>
              <Button
                type="button"
                variant="soft"
                size="icon"
                aria-label={`Nghe câu ${i + 1}`}
                onClick={() => {
                  player.unlock()
                  player.playLine(i)
                }}
              >
                <Volume2Icon />
              </Button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
