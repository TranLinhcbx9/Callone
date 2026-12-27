import type { CSSProperties } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/shared/lib/utils'

export interface IconTileProps {
  icon: LucideIcon
  /** Góc màu có sẵn của avatar: 18, 62, 112, 168, 215, 262, 305 hoặc 350. */
  hue: number
  size?: 'md' | 'lg'
}

/** Ô icon màu pastel của một tình huống. Chỉ để nhìn, tên bài luôn có bằng chữ bên cạnh. */
export function IconTile({ icon: Icon, hue, size = 'md' }: IconTileProps) {
  return (
    <span
      aria-hidden="true"
      style={{ '--avatar-hue': hue } as CSSProperties}
      className={cn(
        'avatar-tone inline-flex shrink-0 items-center justify-center',
        size === 'lg' ? 'size-20 rounded-3xl' : 'size-11 rounded-xl',
      )}
    >
      <Icon className={size === 'lg' ? 'size-9' : 'size-[1.375rem]'} strokeWidth={size === 'lg' ? 1.75 : 2} />
    </span>
  )
}
