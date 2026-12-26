import { HardDriveIcon } from 'lucide-react'
import { Notice } from '@/shared/ui/Notice'
import { Button } from '@/shared/ui/button'

export function ConnectCard({ configured, onConnect }: { configured: boolean; onConnect: () => void }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
      <div className="flex items-start gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
          <HardDriveIcon className="size-5" aria-hidden="true" />
        </span>
        <div>
          <p className="text-body font-semibold">Lưu vào Drive của bạn</p>
          <p className="mt-0.5 text-small text-muted-foreground">
            Kết nối Google để lưu và đọc lại. Callone chỉ đụng được file do chính nó tạo.
          </p>
        </div>
      </div>
      {configured ? (
        <Button variant="outline" size="lg" className="mt-3 w-full" onClick={onConnect}>
          Kết nối tài khoản Google
        </Button>
      ) : (
        <Notice tone="warning" className="mt-3">
          Chưa cấu hình Google Client ID nên chưa lưu lên Drive được. Chữ bạn viết vẫn được giữ trên máy này.
        </Notice>
      )}
    </div>
  )
}
