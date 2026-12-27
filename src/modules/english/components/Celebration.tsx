import { useEffect, useState, type CSSProperties } from 'react'
import '@/modules/english/motion.css'

export interface CelebrationProps {
  active: boolean
}

const BITS = 18
const LIFE_MS = 1400
const COLORS = ['var(--chart-2)', 'var(--positive)', 'var(--warning)', 'var(--negative)']

/** Mảnh bay tỏa tròn, lệch xa gần cho tự nhiên. Tính sẵn, không ngẫu nhiên, để vẽ lại không nhảy chỗ. */
const PIECES = Array.from({ length: BITS }, (_, index) => {
  const angle = (index / BITS) * 2 * Math.PI
  const distance = 78 + ((index * 37) % 5) * 13
  return {
    x: Math.round(Math.cos(angle) * distance),
    // Nâng lên một chút: giấy tung lên rồi mới rơi.
    y: Math.round(Math.sin(angle) * distance * 0.85) - 12,
    r: ((index * 83) % 360) - 180,
    color: COLORS[index % COLORS.length],
    round: index % 3 === 0,
  }
})

/** Giấy vụn tung ra từ giữa phần tử cha (cha cần position: relative). Chỉ để nhìn, tự gỡ sau 1,4 giây. */
export function Celebration({ active }: CelebrationProps) {
  return active ? <Burst /> : null
}

function Burst() {
  const [over, setOver] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setOver(true), LIFE_MS)
    return () => window.clearTimeout(timer)
  }, [])
  if (over) return null

  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-1/2 left-1/2 z-10">
      {PIECES.map((piece, index) => (
        <span
          key={index}
          className={`en-bit absolute -mt-1 -ml-1 ${piece.round ? 'size-2 rounded-full' : 'h-3 w-1.5 rounded-[2px]'}`}
          style={{ '--x': `${piece.x}px`, '--y': `${piece.y}px`, '--r': `${piece.r}deg`, backgroundColor: piece.color } as CSSProperties}
        />
      ))}
    </div>
  )
}
