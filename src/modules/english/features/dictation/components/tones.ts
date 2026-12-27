import type { CSSProperties } from 'react'
import type { CastRole } from '@/modules/english/domain/voice'

/** Góc màu cố định theo vai, cho lớp avatar-tone. */
const HUES: Record<CastRole, number> = { f: 350, m: 215 }

export const toneOf = (who: CastRole) => ({ '--avatar-hue': HUES[who] }) as CSSProperties
