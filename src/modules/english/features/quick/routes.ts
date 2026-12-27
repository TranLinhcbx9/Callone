import type { RouteObject } from 'react-router'

/** Route của Phản xạ, đường dẫn tương đối so với /english. Không import nội dung: file này được nạp ngay từ đầu. */
export const quickRoutes: RouteObject[] = [
  {
    path: 'quick',
    lazy: () => import('@/modules/english/features/quick/pages/QuickPage').then((m) => ({ Component: m.QuickPage })),
  },
]
