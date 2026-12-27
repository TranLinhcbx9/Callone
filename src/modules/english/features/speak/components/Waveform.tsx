import { useMemo, type CSSProperties } from 'react'
import '@/modules/english/motion.css'
import { barsOf, type Take } from '@/modules/english/features/speak/domain/samples'
import { useReducedMotion } from '@/modules/english/hooks/useReducedMotion'
import { cn } from '@/shared/lib/utils'

export interface WaveformProps {
  take: Take
  count?: number
  /** Đang phát: bản sao màu nhấn hiện dần từ trái sang theo đúng thời lượng. */
  playing?: boolean
}

/** Sóng tĩnh của bản ghi. Chỉ để nhìn. */
export function Waveform({ take, count = 28, playing }: WaveformProps) {
  const bars = useMemo(() => barsOf(take, count), [take, count])
  const reduced = useReducedMotion()

  return (
    <span aria-hidden="true" className="flex h-7 min-w-0 flex-1 items-center gap-px">
      {bars.map((bar, index) => {
        const height = `${Math.max(10, bar * 100)}%`
        return (
          <span
            key={index}
            className="en-rise relative min-w-0 flex-1 rounded-full bg-foreground/25"
            style={{ height, '--i': index } as CSSProperties}
          >
            <span
              className={cn('absolute inset-0 rounded-full bg-primary', playing ? 'opacity-100' : 'opacity-0')}
              style={
                playing && !reduced
                  ? { transition: 'opacity 80ms linear', transitionDelay: `${(index * take.ms) / count}ms` }
                  : undefined
              }
            />
          </span>
        )
      })}
    </span>
  )
}
