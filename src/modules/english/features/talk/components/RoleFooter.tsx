import type { Ref } from 'react'
import '@/modules/english/motion.css'
import { Button } from '@/shared/ui/button'

export interface RoleFooterProps {
  /** Câu cần nói, bằng tiếng Việt. */
  meaning: string
  revealed: boolean
  onReveal: () => void
  onNext: () => void
  onSkip: () => void
  primaryRef: Ref<HTMLButtonElement>
}

export function RoleFooter({ meaning, revealed, onReveal, onNext, onSkip, primaryRef }: RoleFooterProps) {
  return (
    <div className="flex flex-col gap-2">
      {/* Giữ nguyên cả khi đã hiện câu, để các nút không nhảy chỗ. */}
      <div className="text-center">
        <p className="text-small font-medium text-muted-foreground">Đến lượt bạn, nói to:</p>
        <p key={meaning} className="en-card-in mt-1 text-title font-semibold">
          "{meaning}"
        </p>
        <p className="mt-1 text-small text-muted-foreground">Phần này không ghi âm, bạn tự so với câu mẫu.</p>
      </div>
      {/* Một nút đổi chữ ở đúng một chỗ, để ngón cái không phải tìm. */}
      <Button ref={primaryRef} type="button" size="lg" className="w-full" onClick={revealed ? onNext : onReveal}>
        {revealed ? 'Tiếp tục' : 'Hiện câu'}
      </Button>
      <Button type="button" variant="ghost" className="w-full" onClick={onSkip}>
        Bỏ qua đóng vai
      </Button>
    </div>
  )
}
