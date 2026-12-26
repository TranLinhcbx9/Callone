import type { RouteObject } from 'react-router'

const writePage = () => import('@/modules/journal/pages/WritePage')

/**
 * Route con của module, đường dẫn tương đối so với /journal. Mọi trang lazy-load.
 * Trang gốc có thêm loader nhận kết quả đăng nhập Google (redirect URI là /journal).
 * 'calendar' là đoạn tĩnh nên router ưu tiên nó hơn ':date'.
 */
export const journalRoutes: RouteObject[] = [
  {
    index: true,
    lazy: () =>
      Promise.all([writePage(), import('@/modules/journal/pages/authReturnLoader')]).then(([page, auth]) => ({
        Component: page.WritePage,
        loader: auth.authReturnLoader,
      })),
  },
  {
    path: 'calendar',
    lazy: () => import('@/modules/journal/pages/CalendarPage').then((m) => ({ Component: m.CalendarPage })),
  },
  { path: ':date', lazy: () => writePage().then((m) => ({ Component: m.WritePage })) },
]
