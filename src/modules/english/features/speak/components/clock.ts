/** 63000 thành "1:03". Bản ghi rất ngắn vẫn ghi 0:01. */
export function formatClock(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000))
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
}
