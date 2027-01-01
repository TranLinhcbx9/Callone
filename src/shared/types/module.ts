import type { ComponentType } from 'react'
import type { RouteObject } from 'react-router'
import type { Account } from '@/shared/lib/auth'

/**
 * open: ai cũng xem được dữ liệu chung, đăng nhập thì sửa được phần của mình.
 * link: ai có link bí mật thì dùng được, đăng nhập không đổi gì.
 * personal: ai cũng dùng được, chỉ đăng nhập mới lưu và đồng bộ.
 * private: phải đăng nhập.
 * Khung app lo màn khóa và lời mời đăng nhập. Luật đọc ghi dữ liệu mỗi module vẫn tự viết ở database.
 */
export type ModuleAccess = 'open' | 'link' | 'personal' | 'private'

/** Việc một module làm theo tài khoản. App gọi, module tự cài đặt. */
export interface AccountHooks {
  /** Mỗi lần mở app khi đang đăng nhập, và ngay sau khi đăng nhập. */
  onSignedIn?(account: Account): void | Promise<void>
  /** Câu cảnh báo nếu đăng xuất bây giờ sẽ mất dữ liệu, không thì null. */
  unsavedWarning?(): string | null
  /** Xóa dữ liệu của tài khoản khỏi máy này. */
  onSignOut?(): void | Promise<void>
}

/** ready: dùng được. soon: hiện trên Home dạng "sắp có", chưa vào được. */
export type ModuleStatus = 'ready' | 'soon'

/**
 * Hợp đồng của một module trong super app. Thêm module mới:
 * tạo src/modules/<id>/index.ts export một AppModule, rồi thêm 1 dòng vào src/app/registry.ts.
 */
export interface AppModule {
  /** kebab-case, duy nhất. Dùng làm tiền tố cho query key và key localStorage. */
  id: string
  title: string
  description: string
  icon: ComponentType<{ className?: string }>
  /** Đường dẫn gốc của module, ví dụ '/bill-split'. */
  basePath: `/${string}`
  access: ModuleAccess
  status: ModuleStatus
  /**
   * Route con với đường dẫn tương đối so với basePath.
   * Mọi trang phải lazy-load để module nằm ở chunk riêng, không làm nặng Home.
   */
  routes: RouteObject[]
  /** Widget nhỏ hiện trên Home, lazy-load. Tùy chọn. */
  loadHomeWidget?: () => Promise<{ default: ComponentType }>
  /** Lazy-load để dữ liệu của module không nằm trong chunk đầu. */
  loadAccountHooks?: () => Promise<AccountHooks>
}
