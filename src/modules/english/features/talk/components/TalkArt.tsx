import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { IconTile } from '@/modules/english/components/IconTile'
import type { Situation } from '@/modules/english/content/types'
import { SITUATION_ICONS } from '@/modules/english/features/talk/components/situationIcons'
import { cn } from '@/shared/lib/utils'

export interface TalkArtProps {
  /** Có thì ô icon của bài nằm trên hai bong bóng. */
  situation?: Pick<Situation, 'icon' | 'hue'>
  size: 'md' | 'lg'
}

const order = (index: number) => ({ '--i': index }) as CSSProperties

/** Hai bong bóng chồng nhau, tô bằng màu của theme. Chỉ để nhìn. */
export function TalkArt({ situation, size }: TalkArtProps) {
  return (
    <div aria-hidden="true" className={cn('relative shrink-0', size === 'lg' ? 'h-36 w-52' : 'h-[4.5rem] w-[6.5rem]')}>
      <svg viewBox="0 0 208 144" className="size-full" fill="none">
        <g className="en-rise" style={order(0)}>
          <path
            d="M20 8h112a16 16 0 0 1 16 16v40a16 16 0 0 1-16 16H44L20 98V80a16 16 0 0 1-16-16V24A16 16 0 0 1 20 8Z"
            className="fill-card stroke-border"
            strokeWidth="2"
          />
          <path d="M28 34h88M28 54h56" className="stroke-border" strokeWidth="7" strokeLinecap="round" />
        </g>
        <g className="en-rise" style={order(2)}>
          <path
            d="M88 56h100a16 16 0 0 1 16 16v34a16 16 0 0 1-16 16v16l-24-16H88a16 16 0 0 1-16-16V72a16 16 0 0 1 16-16Z"
            className="fill-primary-soft stroke-card"
            strokeWidth="4"
          />
          <path d="M96 80h80M96 99h48" className="stroke-primary/35" strokeWidth="7" strokeLinecap="round" />
        </g>
      </svg>
      {situation && (
        <div className={cn('en-rise absolute', size === 'lg' ? 'top-0 right-0' : '-top-1 -right-2')} style={order(3)}>
          <IconTile icon={SITUATION_ICONS[situation.icon]} hue={situation.hue} size={size === 'lg' ? 'lg' : 'md'} />
        </div>
      )}
    </div>
  )
}
