/** Vạch tiến độ mảnh dưới header của bài học. */
export function ProgressBar({ done, total }: { done: number; total: number }) {
  return (
    <div
      role="progressbar"
      aria-label="Tiến độ bài học"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={done}
      className="h-1 overflow-hidden rounded-full bg-muted"
    >
      <div
        className="h-full rounded-full bg-primary transition-[width] duration-300 ease-soft"
        style={{ width: total ? `${(done / total) * 100}%` : 0 }}
      />
    </div>
  )
}
