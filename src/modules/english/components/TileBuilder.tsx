import { useEffect, useRef } from 'react'
import { CheckIcon, XIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import type { Tile } from '@/modules/english/domain/tiles'
import { cn } from '@/shared/lib/utils'

export interface TileBuilderProps {
  tiles: readonly Tile[]
  /** Key của các mảnh trong câu, đúng thứ tự. */
  picked: readonly string[]
  /** Dấu cuối câu. */
  end: string
  /** null: đang ghép. Có kết quả thì khóa, tới khi nơi dùng đặt lại null. */
  result: boolean | null
  onChange: (keys: string[]) => void
}

const TILE =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border px-3.5 text-body font-medium transition-[background-color,border-color,color,scale] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30 active:not-aria-disabled:scale-[0.96]'

/** Ghép câu từ các mảnh: chạm mảnh trong khay để thêm vào câu, chạm mảnh trong câu để bỏ ra. */
export function TileBuilder({ tiles, picked, end, result, onChange }: TileBuilderProps) {
  const root = useRef<HTMLDivElement>(null)
  // Mảnh vừa chạm biến mất khỏi chỗ cũ, phải đưa focus tới chỗ mới thì người dùng bàn phím mới đi tiếp được.
  const focusNext = useRef<string | null>(null)
  useEffect(() => {
    if (!focusNext.current) return
    const target = root.current?.querySelector<HTMLElement>(`[data-tile="${focusNext.current}"]`)
    focusNext.current = null
    target?.focus({ preventScroll: true })
  }, [picked])

  const locked = result !== null
  const byKey = new Map(tiles.map((tile) => [tile.key, tile]))
  const used = new Set(picked)
  const sentence = picked.flatMap((key) => byKey.get(key) ?? [])

  function add(key: string) {
    if (locked || used.has(key)) return
    const from = tiles.findIndex((tile) => tile.key === key)
    const next = [...tiles.slice(from + 1), ...tiles.slice(0, from)].find((tile) => !used.has(tile.key))
    focusNext.current = next ? `tray-${next.key}` : `line-${key}`
    onChange([...picked, key])
  }

  function remove(key: string) {
    if (locked) return
    focusNext.current = `tray-${key}`
    onChange(picked.filter((item) => item !== key))
  }

  return (
    <div ref={root} className="flex flex-col gap-6">
      <div className={cn(result === true && 'en-pop', result === false && 'en-shake')}>
        {/* Hàng mảnh cao 2.75rem cộng khe 0.5rem, nên dòng kẻ vở lặp mỗi 3.25rem, nằm giữa khe. */}
        <div
          role="group"
          aria-label="Câu của bạn"
          className="relative flex min-h-[6.5rem] flex-wrap content-start items-center gap-2 bg-[repeating-linear-gradient(transparent_0,transparent_calc(3rem_-_1px),var(--input)_calc(3rem_-_1px),var(--input)_3rem,transparent_3rem,transparent_3.25rem)] pb-2"
        >
          {sentence.length === 0 && (
            <p className="flex min-h-11 items-center px-1 text-small text-muted-foreground">Chạm từng từ để ghép câu</p>
          )}
          {sentence.map((tile, index) => (
            // Mọi mảnh cùng một khung bọc: thêm mảnh mới thì mảnh trước không bị gắn lại và chạy lại hiệu ứng.
            <span key={tile.key} className="inline-flex items-center gap-2">
              <button
                type="button"
                data-tile={`line-${tile.key}`}
                aria-label={`Bỏ ${tile.text}`}
                aria-disabled={locked || undefined}
                onClick={() => remove(tile.key)}
                className={cn(
                  TILE,
                  'en-tile',
                  result === null && 'border-transparent bg-primary-soft text-primary-soft-foreground hover:bg-primary-soft/70',
                  result === true && 'border-positive/40 bg-positive-soft text-positive',
                  result === false && 'border-negative/40 bg-negative-soft text-negative',
                )}
              >
                <span lang="en">{tile.text}</span>
              </button>
              {/* Đi liền mảnh cuối, để dấu câu không rớt một mình xuống dòng dưới. */}
              {index === sentence.length - 1 && (
                <>
                  <span aria-hidden="true" className="-ml-1 text-headline font-semibold text-muted-foreground">
                    {end}
                  </span>
                  {result === true && <CheckIcon className="size-5 text-positive" aria-hidden="true" />}
                  {result === false && <XIcon className="size-5 text-negative" aria-hidden="true" />}
                </>
              )}
            </span>
          ))}
        </div>
      </div>

      <div role="group" aria-label="Các từ để ghép" className="flex flex-wrap justify-center gap-2">
        {tiles.map((tile) =>
          used.has(tile.key) ? (
            // Giữ chỗ đúng cỡ mảnh, để khay không dồn lại dưới ngón tay đang bấm nhanh.
            <span key={tile.key} aria-hidden="true" className={cn(TILE, 'border-dashed border-input bg-muted/50')}>
              <span className="invisible">{tile.text}</span>
            </span>
          ) : (
            <button
              key={tile.key}
              type="button"
              lang="en"
              data-tile={`tray-${tile.key}`}
              aria-disabled={locked || undefined}
              onClick={() => add(tile.key)}
              className={cn(TILE, 'border-input bg-card shadow-xs', locked ? 'opacity-60' : 'hover:bg-accent')}
            >
              {tile.text}
            </button>
          ),
        )}
      </div>

      <p role="status" className="sr-only">
        {result === true && 'Đúng'}
        {result === false && 'Chưa đúng'}
      </p>
    </div>
  )
}
