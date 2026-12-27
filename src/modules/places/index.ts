import { UtensilsCrossedIcon } from 'lucide-react'
import { placesRoutes } from '@/modules/places/routes'
import type { AppModule } from '@/shared/types/module'

/**
 * Cửa chính của module Quán ăn. app/ chỉ được import file này.
 * access 'public': chưa có đăng nhập, dữ liệu được bảo vệ bằng link bí mật (docs/contracts/places-api.md).
 */
export const placesModule: AppModule = {
  id: 'places',
  title: 'Quán ăn',
  description: 'Quán đã ăn và muốn thử, gửi bạn bè cùng xem.',
  icon: UtensilsCrossedIcon,
  basePath: '/places',
  access: 'public',
  status: 'ready',
  routes: placesRoutes,
}
