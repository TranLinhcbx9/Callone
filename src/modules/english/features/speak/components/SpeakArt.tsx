import { MicIcon } from 'lucide-react'
import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { IconTile } from '@/modules/english/components/IconTile'
import { SITUATION_ICONS } from '@/modules/english/components/situationIcons'
import type { Situation } from '@/modules/english/content/types'
import { cn } from '@/shared/lib/utils'

const BARS = ['h-4', 'h-8', 'h-12']

const order = (index: number) => ({ '--i': index }) as CSSProperties

function Bars({ reverse }: { reverse?: boolean }) {
  return (
    <span className={cn('en-rise flex items-center gap-1.5', reverse && 'flex-row-reverse')} style={order(2)}>
      {BARS.map((height) => (
        <span key={height} className={cn('w-1.5 rounded-full bg-primary/40', height)} />
      ))}
    </span>
  )
}

/** Ô icon của bài giữa hai cụm sóng âm, góc dưới có micro. Chỉ để nhìn. */
export function SpeakArt({ situation }: { situation: Pick<Situation, 'icon' | 'hue'> }) {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-6">
      <Bars />
      <span className="en-rise relative" style={order(0)}>
        <IconTile icon={SITUATION_ICONS[situation.icon]} hue={situation.hue} size="lg" />
        <span className="absolute -right-3 -bottom-3 flex size-10 items-center justify-center rounded-full border-4 border-background bg-primary text-primary-foreground">
          <MicIcon className="size-4" />
        </span>
      </span>
      <Bars reverse />
    </div>
  )
}
