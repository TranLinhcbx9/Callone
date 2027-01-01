import { BookOpenIcon } from 'lucide-react'
import { journalRoutes } from '@/modules/journal/routes'
import type { AppModule } from '@/shared/types/module'

/**
 * Cửa chính của module Nhật ký. app/ chỉ được import file này.
 * access 'private': phải đăng nhập tài khoản Callone mới vào được. Bài viết vẫn không đi qua Callone: quyền Drive
 * xin riêng, mỗi người ghi vào Drive của chính mình.
 */
export const journalModule: AppModule = {
  id: 'journal',
  title: 'Nhật ký',
  description: 'Viết lại một ngày, lưu thành Google Docs trong Drive của bạn.',
  icon: BookOpenIcon,
  basePath: '/journal',
  access: 'private',
  status: 'ready',
  routes: journalRoutes,
  loadAccountHooks: () => import('@/modules/journal/accountHooks').then((m) => m.journalAccountHooks),
}
