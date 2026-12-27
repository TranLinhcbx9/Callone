import { dictationRoutes } from '@/modules/english/features/dictation/routes'
import { listenRoutes } from '@/modules/english/features/listen/routes'
import { phrasesRoutes } from '@/modules/english/features/phrases/routes'
import { quickRoutes } from '@/modules/english/features/quick/routes'
import { speakRoutes } from '@/modules/english/features/speak/routes'
import { talkRoutes } from '@/modules/english/features/talk/routes'
import type { RouteObject } from 'react-router'

/** Route con của module, đường dẫn tương đối so với /english. Mọi trang lazy-load. */
export const englishRoutes: RouteObject[] = [
  {
    index: true,
    lazy: () => import('@/modules/english/pages/EnglishHomePage').then((m) => ({ Component: m.EnglishHomePage })),
  },
  { path: 'learn', lazy: () => import('@/modules/english/pages/LearnPage').then((m) => ({ Component: m.LearnPage })) },
  { path: 'words', lazy: () => import('@/modules/english/pages/WordsPage').then((m) => ({ Component: m.WordsPage })) },
  {
    path: 'words/:list',
    lazy: () => import('@/modules/english/pages/WordListPage').then((m) => ({ Component: m.WordListPage })),
  },
  ...talkRoutes,
  ...phrasesRoutes,
  ...listenRoutes,
  ...dictationRoutes,
  ...quickRoutes,
  ...speakRoutes,
]
