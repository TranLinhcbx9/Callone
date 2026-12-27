import type { RouteObject } from 'react-router'

/** Route của Luyện nói, đường dẫn tương đối so với /english. Không import nội dung: file này nằm trong gói chính. */
export const speakRoutes: RouteObject[] = [
  {
    path: 'speak',
    lazy: () => import('@/modules/english/features/speak/pages/SpeakListPage').then((m) => ({ Component: m.SpeakListPage })),
  },
  {
    path: 'speak/:id',
    lazy: () => import('@/modules/english/features/speak/pages/ConversationPage').then((m) => ({ Component: m.ConversationPage })),
  },
  {
    path: 'speak/:id/lines',
    lazy: () => import('@/modules/english/features/speak/pages/LinesPage').then((m) => ({ Component: m.LinesPage })),
  },
]
