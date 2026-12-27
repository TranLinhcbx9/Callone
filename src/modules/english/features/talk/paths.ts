export const talkPaths = {
  list: () => '/english/talk',
  lesson: (id: string) => `/english/talk/${id}`,
} as const
