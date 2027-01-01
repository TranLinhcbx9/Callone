import { UtensilsCrossedIcon } from 'lucide-react'
import { placesRoutes } from '@/modules/places/routes'
import type { AppModule } from '@/shared/types/module'

/**
 * Cửa chính của module Quán ăn. app/ chỉ được import file này.
 * access 'open': ai cũng xem được hồ sơ công khai, đăng nhập thì sửa được phần của mình. Quyền thật nằm ở các hàm
 * pl_* (docs/contracts/places-api.md).
 */
export const placesModule: AppModule = {
  id: 'places',
  title: 'Quán ăn',
  description: 'Quán đã ăn và muốn thử, gửi bạn bè cùng xem.',
  icon: UtensilsCrossedIcon,
  basePath: '/places',
  access: 'open',
  status: 'ready',
  routes: placesRoutes,
  loadAccountHooks: () => import('@/modules/places/hooks/account').then((m) => m.accountHooks),
}
