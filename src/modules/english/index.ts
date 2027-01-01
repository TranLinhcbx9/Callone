import { LanguagesIcon } from 'lucide-react'
import { englishRoutes } from '@/modules/english/routes'
import type { AppModule } from '@/shared/types/module'

/**
 * Cửa chính của module Học tiếng Anh. app/ chỉ được import file này.
 * access 'personal': chưa đăng nhập vẫn học được nhưng không lưu; đăng nhập thì tiến độ được lưu và đồng bộ.
 */
export const englishModule: AppModule = {
  id: 'english',
  title: 'Học tiếng Anh',
  description: 'Luyện hội thoại và ôn từ mỗi ngày.',
  icon: LanguagesIcon,
  basePath: '/english',
  access: 'personal',
  status: 'ready',
  routes: englishRoutes,
  loadAccountHooks: () => import('@/modules/english/data/accountHooks').then((m) => m.accountHooks),
}
