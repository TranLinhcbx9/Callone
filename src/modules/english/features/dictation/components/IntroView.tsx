import type { Ref } from 'react'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { PlayAllButton, VolumeHint } from '@/modules/english/features/dictation/components/PlayControls'
import { SceneStage } from '@/modules/english/features/dictation/components/SceneStage'
import type { Mode } from '@/modules/english/features/dictation/domain/draft'
import type { ScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { SegmentedControl } from '@/shared/ui/SegmentedControl'

const MODES = [
  { value: 'whole', label: 'Cả đoạn' },
  { value: 'line', label: 'Từng câu' },
] as const

const EXPLAIN: Record<Mode, string> = {
  whole: 'Nghe và chép cả cảnh vào một ô, rồi sửa từng câu.',
  line: 'Dễ hơn: nghe và chép xong câu này mới sang câu kế.',
}

export interface IntroViewProps {
  scene: Scene
  player: ScenePlayer
  mode: Mode
  onMode: (mode: Mode) => void
  headingRef: Ref<HTMLHeadingElement>
}

export function IntroView({ scene, player, mode, onMode, headingRef }: IntroViewProps) {
  return (
    <div className="en-card-in flex flex-1 flex-col justify-center gap-5 text-center">
      <h2 ref={headingRef} tabIndex={-1} className="sr-only">
        Mở đầu cảnh
      </h2>
      <p className="text-body">{scene.setting}</p>
      <SceneStage scene={scene} playing={player.playing?.index ?? null} heard={player.resumeAt > 0 ? player.resumeAt + 1 : 0} />
      <PlayAllButton player={player} className="self-center" />
      <div className="flex flex-col gap-2">
        <SegmentedControl ariaLabel="Cách chép" value={mode} onValueChange={onMode} options={MODES} />
        <p className="text-small text-muted-foreground">{EXPLAIN[mode]}</p>
      </div>
      <VolumeHint />
    </div>
  )
}
