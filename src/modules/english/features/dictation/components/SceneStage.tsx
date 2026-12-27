import { IconTile } from '@/modules/english/components/IconTile'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { SCENE_ICONS } from '@/modules/english/features/dictation/components/sceneIcons'
import { SpeakerAvatar } from '@/modules/english/features/dictation/components/SpeakerAvatar'
import { toneOf } from '@/modules/english/features/dictation/components/tones'
import { cn } from '@/shared/lib/utils'

export interface SceneStageProps {
  scene: Scene
  /** Câu đang phát, null khi đang im. */
  playing: number | null
  /** Số câu đã phát, để tô các chấm khi đang dừng giữa chừng. */
  heard: number
}

/** Sân khấu của một cảnh: hai nhân vật, người đang nói nhô lên, mỗi câu một chấm. */
export function SceneStage({ scene, playing, heard }: SceneStageProps) {
  const speaker = playing === null ? null : scene.lines[playing]?.who
  const face = (who: 'f' | 'm') => (
    <div
      className={cn(
        'flex w-24 flex-col items-center gap-2 transition-[transform,opacity] duration-200',
        speaker === who && 'scale-110',
        speaker && speaker !== who && 'opacity-60',
      )}
    >
      <SpeakerAvatar who={who} name={scene.cast[who]} size="lg" speaking={speaker === who} />
      <p className="text-small font-medium">{scene.cast[who]}</p>
    </div>
  )
  const filled = playing === null ? heard : playing + 1

  return (
    <div className="flex flex-col items-center gap-3">
      <IconTile icon={SCENE_ICONS[scene.icon]} hue={scene.hue} />
      <div className="flex items-center justify-center gap-3">
        {face('f')}
        <span aria-hidden="true" className={cn('flex h-6 items-center gap-1 text-muted-foreground', speaker && 'en-typing')}>
          {[2, 4, 6, 4, 2].map((height, i) => (
            <span key={i} className="w-1 rounded-full bg-current" style={{ height: `${speaker ? height * 4 : 4}px` }} />
          ))}
        </span>
        {face('m')}
      </div>
      <div aria-hidden="true" className="flex flex-wrap justify-center gap-1.5">
        {scene.lines.map((line, i) => (
          <span
            key={i}
            style={toneOf(line.who)}
            className={cn('avatar-tone size-2 rounded-full transition-transform duration-200', playing === i && 'scale-150')}
          >
            <span className={cn('block size-full rounded-full bg-current', i < filled ? 'opacity-100' : 'opacity-0')} />
          </span>
        ))}
      </div>
    </div>
  )
}
