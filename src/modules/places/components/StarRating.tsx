import { StarIcon } from 'lucide-react'
import { RadioGroup } from 'radix-ui'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

const STARS = [1, 2, 3, 4, 5] as const

export interface StarRatingProps {
  /** 1 tới 5, null là chưa chấm. */
  value: number | null
  /** Có onChange thì chấm được (nhóm radio), không thì chỉ hiện và không vẽ gì khi chưa chấm. */
  onChange?: (value: number | null) => void
  /** Tên cho trình đọc màn hình, nói rõ điểm của ai. */
  label?: string
  /** Cỡ của dạng chỉ hiện: sm cho dòng danh sách, md cho trang quán. */
  size?: 'sm' | 'md'
  className?: string
}

/** Dùng màu hổ phách trầm của theme, không phải vàng tươi như sao Google, để người xem không nhầm hai loại. */
function Star({ filled, className }: { filled: boolean; className: string }) {
  return (
    <StarIcon
      aria-hidden="true"
      className={cn(className, filled ? 'fill-warning text-warning' : 'text-muted-foreground/40')}
    />
  )
}

/** Điểm chủ danh sách tự chấm. */
export function StarRating({ value, onChange, label = 'Điểm', size = 'sm', className }: StarRatingProps) {
  if (!onChange) {
    if (value === null) return null
    return (
      <span
        role="img"
        aria-label={`${label}: ${value} trên 5 sao`}
        className={cn('inline-flex shrink-0 items-center gap-0.5', className)}
      >
        {STARS.map((star) => (
          <Star key={star} filled={star <= value} className={size === 'sm' ? 'size-3.5' : 'size-5'} />
        ))}
      </span>
    )
  }

  return (
    <div className={cn('flex flex-wrap items-center gap-x-2', className)}>
      <RadioGroup.Root
        aria-label={label}
        orientation="horizontal"
        value={value === null ? '' : String(value)}
        onValueChange={(next) => onChange(Number(next))}
        className="-ml-2 flex items-center"
      >
        {STARS.map((star) => (
          <RadioGroup.Item
            key={star}
            value={String(star)}
            aria-label={`${star} sao`}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/30"
          >
            <Star filled={value !== null && star <= value} className="size-6" />
          </RadioGroup.Item>
        ))}
      </RadioGroup.Root>
      {value !== null && (
        // Nhóm radio không bỏ chọn được bằng cách bấm lại, mà điểm thì không bắt buộc.
        <Button type="button" variant="ghost" className="text-muted-foreground" onClick={() => onChange(null)}>
          Bỏ điểm
        </Button>
      )}
    </div>
  )
}
