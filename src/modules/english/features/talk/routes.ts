import type { RouteObject } from 'react-router'

/** Route của Hội thoại, đường dẫn tương đối so với /english. Không import nội dung: file này nằm trong gói chính. */
export const talkRoutes: RouteObject[] = [
  {
    path: 'talk',
    lazy: () => import('@/modules/english/features/talk/pages/TalkListPage').then((m) => ({ Component: m.TalkListPage })),
  },
  {
    path: 'talk/:id',
    lazy: () => import('@/modules/english/features/talk/pages/TalkLessonPage').then((m) => ({ Component: m.TalkLessonPage })),
  },
]
