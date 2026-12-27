import { LanguagesIcon } from 'lucide-react'
import { englishRoutes } from '@/modules/english/routes'
import type { AppModule } from '@/shared/types/module'

/**
 * Cửa chính của module Học tiếng Anh. app/ chỉ được import file này.
 * access 'public': tiến độ học chỉ nằm trên máy của người dùng, app không giữ dữ liệu của ai.
 */
export const englishModule: AppModule = {
  id: 'english',
  title: 'Học tiếng Anh',
  description: 'Luyện hội thoại và ôn từ mỗi ngày.',
  icon: LanguagesIcon,
  basePath: '/english',
  access: 'public',
  status: 'ready',
  routes: englishRoutes,
}
