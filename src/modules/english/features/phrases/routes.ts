import type { RouteObject } from 'react-router'

/** Route con của Mẫu câu, đường dẫn tương đối so với /english. */
export const phrasesRoutes: RouteObject[] = [
  {
    path: 'phrases',
    lazy: () =>
      import('@/modules/english/features/phrases/pages/PhrasesPage').then((m) => ({ Component: m.PhrasesPage })),
  },
  {
    path: 'phrases/review',
    lazy: () =>
      import('@/modules/english/features/phrases/pages/PhraseReviewPage').then((m) => ({
        Component: m.PhraseReviewPage,
      })),
  },
]
