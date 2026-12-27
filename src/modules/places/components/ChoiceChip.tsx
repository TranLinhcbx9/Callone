import type { ComponentProps } from 'react'
import { cn } from '@/shared/lib/utils'

/** Chip bật tắt, cùng dáng với chip "Ai trả?" của Chia tiền. */
export function ChoiceChip({ selected, className, ...props }: ComponentProps<'button'> & { selected: boolean }) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      className={cn(
        'inline-flex h-10 max-w-full items-center justify-center rounded-full border px-3.5 transition-[background-color,border-color,color] duration-150 outline-none focus-visible:ring-3 focus-visible:ring-ring/30',
        selected
          ? 'border-primary/50 bg-primary-soft font-medium text-primary-soft-foreground'
          : 'border-border bg-card hover:bg-accent/60',
        className,
      )}
      {...props}
    />
  )
}
