import type { RouteObject } from 'react-router'

const placeFormPage = () =>
  import('@/modules/places/pages/PlaceFormPage').then((m) => ({ Component: m.PlaceFormPage }))

/**
 * Route con của module, đường dẫn tương đối so với /places. Mọi trang lazy-load.
 * l/:token là link chia sẻ (sửa hoặc xem). m/:listId là trang của chủ, không chứa khóa trên URL.
 */
export const placesRoutes: RouteObject[] = [
  {
    index: true,
    lazy: () => import('@/modules/places/pages/PlacesHomePage').then((m) => ({ Component: m.PlacesHomePage })),
  },
  {
    path: 'l/:token',
    lazy: () => import('@/modules/places/pages/SharedListPage').then((m) => ({ Component: m.SharedListPage })),
  },
  {
    path: 'l/:token/p/:placeId',
    lazy: () => import('@/modules/places/pages/SharedPlacePage').then((m) => ({ Component: m.SharedPlacePage })),
  },
  {
    path: 'u/:userId',
    lazy: () => import('@/modules/places/pages/ProfilePage').then((m) => ({ Component: m.ProfilePage })),
  },
  {
    path: 'u/:userId/p/:placeId',
    lazy: () => import('@/modules/places/pages/ProfilePlacePage').then((m) => ({ Component: m.ProfilePlacePage })),
  },
  {
    path: 'm/:listId',
    lazy: () => import('@/modules/places/pages/OwnerListPage').then((m) => ({ Component: m.OwnerListPage })),
  },
  { path: 'm/:listId/new', lazy: placeFormPage },
  {
    path: 'm/:listId/p/:placeId',
    lazy: () => import('@/modules/places/pages/OwnerPlacePage').then((m) => ({ Component: m.OwnerPlacePage })),
  },
  { path: 'm/:listId/p/:placeId/edit', lazy: placeFormPage },
]
