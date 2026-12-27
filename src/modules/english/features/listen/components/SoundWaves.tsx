import type { ReactNode } from 'react'
import '@/modules/english/motion.css'
import { cn } from '@/shared/lib/utils'

/** Ba vạch mỗi bên, thấp nhất ở ngoài cùng. */
const BARS = ['h-9', 'h-6', 'h-3']

function Bars({ active, reverse }: { active: boolean; reverse?: boolean }) {
  return (
    <span aria-hidden="true" className={cn('flex items-center gap-1.5', reverse && 'flex-row-reverse', active && 'en-typing')}>
      {BARS.map((height) => (
        <span key={height} className={cn(
            'w-1 rounded-full transition-[scale,background-color] duration-200',
            height,
            active ? 'bg-primary/60' : 'scale-y-60 bg-primary/25',
          )} />
      ))}
    </span>
  )
}

/** Sóng âm hai bên, chạy khi máy đang đọc. */
export function SoundWaves({ active, children }: { active: boolean; children: ReactNode }) {
  return (
    <div className="flex items-center justify-center gap-7">
      <Bars active={active} reverse />
      {children}
      <Bars active={active} />
    </div>
  )
}
