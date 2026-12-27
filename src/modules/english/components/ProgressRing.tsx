import type { CSSProperties, ReactNode } from 'react'
import '@/modules/english/motion.css'

export interface ProgressRingProps {
  value: number
  max: number
  /** Đường kính, tính bằng px. */
  size: number
  /** Nằm giữa vòng. Vòng không được đọc lên, nên số liệu phải có ở đây hoặc ngay cạnh. */
  children?: ReactNode
}

/** Vòng tiến độ, tự vẽ dần khi hiện ra. */
export function ProgressRing({ value, max, size, children }: ProgressRingProps) {
  const stroke = Math.max(4, Math.round(size * 0.075))
  const radius = (size - stroke) / 2
  const length = 2 * Math.PI * radius
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0

  return (
    <div className="relative inline-flex shrink-0 items-center justify-center" style={{ width: size, height: size }}>
      <svg aria-hidden="true" viewBox={`0 0 ${size} ${size}`} className="absolute inset-0 size-full -rotate-90" fill="none" strokeWidth={stroke}>
        <circle cx={size / 2} cy={size / 2} r={radius} className="stroke-muted" />
        {/* Đầu nét bo tròn nên ở mức 0 vẫn để lại một chấm: không vẽ. */}
        {share > 0 && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeLinecap="round"
            strokeDasharray={length}
            strokeDashoffset={length * (1 - share)}
            className="en-ring stroke-primary"
            style={{ '--en-ring-length': length } as CSSProperties}
          />
        )}
      </svg>
      <div className="relative text-center">{children}</div>
    </div>
  )
}
