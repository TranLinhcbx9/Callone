import type { RouteObject } from 'react-router'

/** Route của Luyện nghe, đường dẫn tương đối so với /english. */
export const listenRoutes: RouteObject[] = [
  {
    path: 'listen',
    lazy: () =>
      import('@/modules/english/features/listen/pages/ListenPage').then((m) => ({ Component: m.ListenPage })),
  },
]
