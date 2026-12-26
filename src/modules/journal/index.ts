import { BookOpenIcon } from 'lucide-react'
import { journalRoutes } from '@/modules/journal/routes'
import type { AppModule } from '@/shared/types/module'

/**
 * Cửa chính của module Nhật ký. app/ chỉ được import file này.
 * access 'public': app không giữ dữ liệu nào của ai, mỗi người đăng nhập Google và ghi vào Drive của chính mình.
 */
export const journalModule: AppModule = {
  id: 'journal',
  title: 'Nhật ký',
  description: 'Viết lại một ngày, lưu thành Google Docs trong Drive của bạn.',
  icon: BookOpenIcon,
  basePath: '/journal',
  access: 'public',
  status: 'ready',
  routes: journalRoutes,
}
