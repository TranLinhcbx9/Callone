import type { RouteObject } from 'react-router'

/** Route của Nghe chép, đường dẫn tương đối so với /english. */
export const dictationRoutes: RouteObject[] = [
  {
    path: 'dictation',
    lazy: () =>
      import('@/modules/english/features/dictation/pages/DictationListPage').then((m) => ({ Component: m.DictationListPage })),
  },
  {
    path: 'dictation/:id',
    lazy: () =>
      import('@/modules/english/features/dictation/pages/DictationPage').then((m) => ({ Component: m.DictationPage })),
  },
]
