import { SearchXIcon } from 'lucide-react'
import { AppLink } from '@/shared/ui/AppLink'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Button } from '@/shared/ui/button'
import { Skeleton } from '@/shared/ui/skeleton'

/** Khung xương phần thân form: vài ô nhập có nhãn, cùng thứ tự với form thật nên trang ít nhảy. */
export function FormSkeleton() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-6">
      {[0, 1, 2, 3, 4].map((row) => (
        <div key={row} className="flex flex-col gap-2">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-10 w-full rounded-lg" />
        </div>
      ))}
    </div>
  )
}

/** Mở form sửa một quán không có trong danh sách: đã bị xóa, hoặc đường dẫn sai. */
export function PlaceNotFound({ listHref }: { listHref: string }) {
  return (
    <EmptyState
      icon={<SearchXIcon />}
      title="Không tìm thấy quán"
      description="Quán này không còn trong danh sách, có thể đã bị xóa ở máy khác."
      action={
        <Button variant="outline" asChild>
          <AppLink href={listHref} replace>
            Về danh sách
          </AppLink>
        </Button>
      }
    />
  )
}
