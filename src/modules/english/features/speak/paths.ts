export const speakPaths = {
  list: () => '/english/speak',
  talk: (id: string) => `/english/speak/${id}`,
  lines: (id: string) => `/english/speak/${id}/lines`,
} as const
