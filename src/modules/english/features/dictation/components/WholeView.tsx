import { useState, type Ref } from 'react'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { DictationField } from '@/modules/english/features/dictation/components/DictationField'
import { keepKeyboard } from '@/modules/english/features/dictation/components/keepKeyboard'
import { LineStepper, PlayAllButton, SlowToggle, VolumeHint } from '@/modules/english/features/dictation/components/PlayControls'
import type { ScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { Button } from '@/shared/ui/button'

export interface WholeViewProps {
  scene: Scene
  player: ScenePlayer
  passage: string
  onPassage: (text: string) => void
  saved: boolean
  blocked: boolean
  onCheck: () => void
  onReveal: () => void
  headingRef: Ref<HTMLHeadingElement>
}

/** Lần chép đầu của cả đoạn: nút nghe dính ngay trên một ô chữ cao cố định. */
export function WholeView({ scene, player, passage, onPassage, saved, blocked, onCheck, onReveal, headingRef }: WholeViewProps) {
  const [cursor, setCursor] = useState(0)
  // Con trỏ đi theo câu đang phát, và đứng lại đó khi dừng.
  if (player.playing && player.playing.index !== cursor) setCursor(player.playing.index)
  const line = scene.lines[cursor]!

  return (
    <div className="flex flex-col gap-3">
      <h2 ref={headingRef} tabIndex={-1} className="sr-only">
        Chép cả đoạn
      </h2>
      <div className="sticky top-0 z-10 -mt-5 flex flex-col gap-2 bg-background pt-3 pb-1">
        <div className="flex justify-between gap-2">
          <PlayAllButton player={player} label="Cả cảnh" />
          <SlowToggle player={player} />
        </div>
        <LineStepper player={player} line={line} name={scene.cast[line.who]} index={cursor} count={scene.lines.length} onStep={setCursor} />
      </div>
      <DictationField
        label="Chép cả cảnh"
        value={passage}
        onChange={onPassage}
        maxLength={2000}
        blocked={blocked}
        className="h-40 md:h-56"
      />
      <p className="min-h-5 text-small text-muted-foreground">{saved ? 'Đã lưu' : ''}</p>
      <Button type="button" size="lg" className="w-full" disabled={!passage.trim()} data-guard="" onClick={onCheck} {...keepKeyboard}>
        Chấm bài
      </Button>
      <Button type="button" variant="ghost" onClick={onReveal}>
        Xem đáp án
      </Button>
      <VolumeHint />
    </div>
  )
}
