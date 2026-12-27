import type { Ref } from 'react'
import '@/modules/english/motion.css'
import { IconTile, type IconTileProps } from '@/modules/english/components/IconTile'
import { AnswerDetails, type AnswerDetailsProps } from '@/modules/english/features/phrases/components/AnswerPanel'
import { Prompt } from '@/modules/english/features/phrases/components/Prompt'

export interface FlipCardProps extends AnswerDetailsProps {
  /** Icon và màu của nhóm câu. */
  tile: Pick<IconTileProps, 'icon' | 'hue'>
  flipped: boolean
  /** Mặt sau, để đưa focus tới sau khi lật. */
  backRef?: Ref<HTMLDivElement>
}

const FACE = 'flex min-h-64 flex-col items-center justify-center gap-5 rounded-2xl border border-border bg-card px-5 py-8 shadow-sm'
const EDGE = 'absolute h-8 rounded-2xl border border-border bg-card shadow-xs'

/** Thẻ nói rồi lật: mặt trước chỉ có đề, mặt sau có câu tiếng Anh. */
export function FlipCard({ phrase, tile, flipped, backRef, onSpeak, speaking }: FlipCardProps) {
  return (
    <div className="relative mb-4">
      {/* Mép hai tấm thẻ phía sau, nằm ngoài phần tử lật. */}
      <div aria-hidden="true" className={`${EDGE} inset-x-6 -bottom-4`} />
      <div aria-hidden="true" className={`${EDGE} inset-x-3 -bottom-2`} />
      <div className="en-flip-scene relative">
        <div className="en-flip" data-flipped={flipped}>
          <div className={`en-flip-front ${FACE}`} inert={flipped} aria-hidden={flipped}>
            <IconTile {...tile} size="lg" />
            <Prompt cue={phrase.cue} vi={phrase.vi} />
            <p className="text-small text-muted-foreground">Nói to rồi lật thẻ</p>
          </div>
          <div ref={backRef} tabIndex={-1} className={`en-flip-back outline-none ${FACE}`} inert={!flipped} aria-hidden={!flipped}>
            <Prompt cue={phrase.cue} vi={phrase.vi} />
            <div className="w-full border-t border-border pt-5">
              <AnswerDetails phrase={phrase} onSpeak={onSpeak} speaking={speaking} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
