import { ChevronLeftIcon, ChevronRightIcon, PlayIcon, SquareIcon, TurtleIcon, Volume2Icon } from 'lucide-react'
import type { SceneLine } from '@/modules/english/features/dictation/content/types'
import { keepKeyboard } from '@/modules/english/features/dictation/components/keepKeyboard'
import { SpeakerAvatar } from '@/modules/english/features/dictation/components/SpeakerAvatar'
import type { ScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { Button } from '@/shared/ui/button'

export const VOLUME_HINT = 'Không nghe thấy? Tăng âm lượng và tắt chế độ im lặng.'

export function VolumeHint() {
  return <p className="text-center text-small text-muted-foreground">{VOLUME_HINT}</p>
}

export function SlowToggle({ player }: { player: ScenePlayer }) {
  return (
    <Button type="button" variant={player.slow ? 'soft' : 'outline'} aria-pressed={player.slow} onClick={player.toggleSlow} {...keepKeyboard}>
      <TurtleIcon />
      Chậm
    </Button>
  )
}

export function PlayAllButton({ player, className, label = 'Nghe cả cảnh' }: { player: ScenePlayer; className?: string; label?: string }) {
  const playing = player.playing?.all === true
  return (
    <Button
      type="button"
      variant="soft"
      className={className}
      onClick={() => {
        if (playing) return player.stop()
        player.unlock()
        player.playAll()
      }}
      {...keepKeyboard}
    >
      {playing ? <SquareIcon /> : <PlayIcon />}
      {playing ? 'Dừng' : player.resumeAt > 0 ? 'Nghe tiếp' : label}
    </Button>
  )
}

export interface LineStepperProps {
  player: ScenePlayer
  line: SceneLine
  name: string
  index: number
  count: number
  onStep: (index: number) => void
}

/** "Nghe lại câu n" và hai nút đổi câu. */
export function LineStepper({ player, line, name, index, count, onStep }: LineStepperProps) {
  const play = (next: number) => {
    onStep(next)
    player.unlock()
    player.playLine(next)
  }
  return (
    <div className="flex items-center gap-2">
      <Button type="button" variant="outline" size="icon-lg" aria-label="Câu trước" disabled={index === 0} onClick={() => play(index - 1)} {...keepKeyboard}>
        <ChevronLeftIcon />
      </Button>
      <Button type="button" variant="outline" size="lg" className="min-w-0 flex-1" onClick={() => play(index)} {...keepKeyboard}>
        <SpeakerAvatar who={line.who} name={name} speaking={player.playing?.index === index} />
        <Volume2Icon />
        <span>Nghe lại câu {index + 1}</span>
        <span className="truncate text-muted-foreground">{name}</span>
      </Button>
      <Button type="button" variant="outline" size="icon-lg" aria-label="Câu sau" disabled={index === count - 1} onClick={() => play(index + 1)} {...keepKeyboard}>
        <ChevronRightIcon />
      </Button>
    </div>
  )
}
