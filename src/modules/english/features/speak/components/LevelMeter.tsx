import { MicIcon } from 'lucide-react'
import { METER_BARS } from '@/modules/english/features/speak/hooks/useCapture'

/**
 * Micro có quầng to theo mức âm và 12 vạch chạy. Đọc --level và --l0..--l11 do useCapture đặt trên phần tử cha.
 * Bật "giảm chuyển động" thì bỏ quầng, vạch đổi ngay không trượt.
 */
export function LevelMeter() {
  return (
    <div aria-hidden="true" className="flex items-center justify-center gap-5 py-1">
      <span className="relative flex size-14 shrink-0 items-center justify-center">
        <span
          className="absolute inset-0 rounded-full bg-primary/20 motion-reduce:hidden"
          style={{ transform: 'scale(calc(1 + var(--level, 0) * 0.45))' }}
        />
        <span className="relative flex size-12 items-center justify-center rounded-full bg-primary-soft text-primary">
          <MicIcon className="size-5" />
        </span>
      </span>
      <span className="flex h-10 items-center gap-1">
        {Array.from({ length: METER_BARS }, (_, index) => (
          <span
            key={index}
            className="h-full w-1.5 rounded-full bg-primary motion-safe:transition-transform motion-safe:duration-75"
            style={{ transform: `scaleY(max(0.12, var(--l${index}, 0)))` }}
          />
        ))}
      </span>
    </div>
  )
}
