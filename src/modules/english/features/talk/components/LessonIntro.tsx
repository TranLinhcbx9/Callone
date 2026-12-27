import type { CSSProperties } from 'react'
import '@/modules/english/motion.css'
import type { Situation } from '@/modules/english/content/types'
import { TalkArt } from '@/modules/english/features/talk/components/TalkArt'

export interface LessonIntroProps {
  situation: Situation
}

const order = (index: number) => ({ '--i': index }) as CSSProperties

export function LessonIntro({ situation }: LessonIntroProps) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <TalkArt situation={situation} size="lg" />
      <p className="en-rise max-w-sm text-body" style={order(1)}>
        {situation.setting}
      </p>
      <div className="en-rise w-full max-w-sm rounded-xl border border-border bg-card p-4 shadow-xs" style={order(2)}>
        <h2 className="text-small font-medium text-muted-foreground">Mục tiêu</h2>
        <p className="mt-1 text-body font-medium">{situation.goal}</p>
      </div>
    </div>
  )
}
