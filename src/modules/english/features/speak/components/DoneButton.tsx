import { CheckIcon } from 'lucide-react'
import type { Ref } from 'react'
import { Button } from '@/shared/ui/button'

/** Nút "Xong" trọn hàng, viền ngoài chạy dần trong lúc im (--quiet) để người học biết sắp hết lượt. */
export function DoneButton({ label = 'Xong', onClick, ref }: { label?: string; onClick: () => void; ref?: Ref<HTMLButtonElement> }) {
  return (
    <div className="relative p-1">
      <Button ref={ref} type="button" size="lg" className="w-full" onClick={onClick}>
        <CheckIcon />
        {label}
      </Button>
      <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full overflow-visible" fill="none">
        <rect
          x="1"
          y="1"
          rx="15"
          pathLength={1}
          strokeWidth="2"
          className="stroke-primary"
          strokeDasharray="1 1"
          style={{ width: 'calc(100% - 2px)', height: 'calc(100% - 2px)', strokeDashoffset: 'calc((1 - var(--quiet, 0)) * 1px)' }}
        />
      </svg>
    </div>
  )
}
