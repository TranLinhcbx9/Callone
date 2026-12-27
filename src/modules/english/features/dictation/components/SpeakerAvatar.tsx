import '@/modules/english/motion.css'
import type { CastRole } from '@/modules/english/domain/voice'
import { toneOf } from '@/modules/english/features/dictation/components/tones'
import { cn } from '@/shared/lib/utils'

/** Hai gương mặt tự vẽ, một nét, lấy màu chữ của avatar-tone. */
function Face({ who }: { who: CastRole }) {
  return (
    <svg viewBox="0 0 64 64" className="size-full" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
      {who === 'f' ? (
        <>
          <path d="M14 46C10 24 18 10 32 10s22 14 18 36" />
          <path d="M18 27c9 0 16-4 19-10 2 6 6 9 10 10" />
          <circle cx="25" cy="34" r="1.5" />
          <circle cx="39" cy="34" r="1.5" />
          <path d="M26 43c4 4 8 4 12 0" />
        </>
      ) : (
        <>
          <path d="M16 30c-1-12 6-19 16-19s17 7 16 19" />
          <path d="M16 26c8 1 13-2 16-8 4 5 9 7 16 6" />
          <path d="M16 30c0 14 7 22 16 22s16-8 16-22" />
          <circle cx="25" cy="33" r="1.5" />
          <circle cx="39" cy="33" r="1.5" />
          <path d="M27 42h10" />
        </>
      )}
    </svg>
  )
}

export interface SpeakerAvatarProps {
  who: CastRole
  /** Chỉ cỡ sm hiện chữ đầu của tên. */
  name?: string
  size?: keyof typeof SIZES
  speaking?: boolean
}

const SIZES = { sm: 'size-8', md: 'size-12 p-1', lg: 'size-20 p-2' }

/** Chỉ để nhìn: tên luôn có bằng chữ bên cạnh. */
export function SpeakerAvatar({ who, name = '', size = 'sm', speaking = false }: SpeakerAvatarProps) {
  return (
    <span
      aria-hidden="true"
      style={toneOf(who)}
      className={cn(
        'avatar-tone relative inline-flex shrink-0 items-center justify-center rounded-full border-2 font-semibold',
        SIZES[size],
        speaking ? 'en-ripple border-primary' : 'border-transparent',
      )}
    >
      {size === 'sm' ? <span className="text-small">{name.charAt(0)}</span> : <Face who={who} />}
      {speaking && (
        <span className="en-typing absolute -bottom-1 flex h-3 items-center gap-0.5 rounded-full bg-primary px-1">
          <span className="h-1.5 w-0.5 rounded-full bg-primary-foreground" />
          <span className="h-2 w-0.5 rounded-full bg-primary-foreground" />
          <span className="h-1.5 w-0.5 rounded-full bg-primary-foreground" />
        </span>
      )}
    </span>
  )
}
