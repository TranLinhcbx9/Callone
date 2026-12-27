import '@/modules/english/motion.css'
import { IconTile, type IconTileProps } from '@/modules/english/components/IconTile'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase } from '@/modules/english/content/types'

export interface IntroPhraseProps {
  phrase: Phrase
  /** Icon và màu của nhóm câu. */
  tile: Pick<IconTileProps, 'icon' | 'hue'>
  /** Câu mới thứ mấy trong lượt. Vạch tiến độ chỉ đếm câu đã hỏi nên không nhích ở các thẻ này. */
  order: number
  count: number
  onSpeak?: () => void
  speaking?: boolean
}

/** Thẻ giới thiệu một câu mới. */
export function IntroPhrase({ phrase, tile, order, count, onSpeak, speaking }: IntroPhraseProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-border bg-card px-5 py-8 text-center shadow-sm">
      <div className="en-pop">
        <IconTile {...tile} size="lg" />
      </div>
      <div className="flex flex-col gap-1">
        <p className="tnum text-small font-medium text-primary">
          Câu mới {order}/{count}
        </p>
        <p className="text-small text-muted-foreground">{phrase.cue}</p>
      </div>
      <p lang="en" className="text-headline font-semibold break-words">
        {phrase.en}
      </p>
      {onSpeak && <SpeakButton label="Nghe câu này" speaking={speaking} onClick={onSpeak} />}
      <p className="text-title">{phrase.vi}</p>
      {phrase.note && <p className="w-full border-t border-border pt-4 text-small text-muted-foreground">{phrase.note}</p>}
    </div>
  )
}
