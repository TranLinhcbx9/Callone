export const dictationPaths = {
  list: () => '/english/dictation',
  scene: (id: string) => `/english/dictation/${id}`,
} as const
