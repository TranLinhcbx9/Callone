import { CheckIcon, ClockIcon, LightbulbIcon, Volume2Icon, ZapIcon, type LucideIcon } from 'lucide-react'
import '@/modules/english/motion.css'
import type { Outcome } from '@/modules/english/features/quick/domain/round'

export interface StageProps {
  /** Đang đọc câu: sóng âm. */
  sounding: boolean
  /** Sắp hết giờ. */
  warm: boolean
  /** null: chưa trả lời. */
  outcome: Outcome | null
}

const CALM = 'bg-primary-soft text-primary-soft-foreground'
const WARM = 'bg-warning-soft text-warning'

/** Sai thì là bóng đèn chứ không phải dấu X: lúc này là lúc học, không phải lúc bị phạt. */
const OUTCOMES: Record<Outcome, { icon: LucideIcon; tone: string }> = {
  right: { icon: CheckIcon, tone: 'bg-positive-soft text-positive en-pop' },
  wrong: { icon: LightbulbIcon, tone: `${WARM} en-pop` },
  timeout: { icon: ClockIcon, tone: `${WARM} en-pop` },
}

function lookOf({ sounding, warm, outcome }: StageProps): { icon: LucideIcon; tone: string } {
  if (sounding) return { icon: Volume2Icon, tone: `${warm ? WARM : CALM} en-ripple` }
  if (outcome) return OUTCOMES[outcome]
  return { icon: ZapIcon, tone: warm ? WARM : CALM }
}

/**
 * Hình tròn ở khoảng trống phía trên câu chuyện, đổi theo từng bước. Chỉ để nhìn, và chỉ dùng chỗ còn thừa:
 * khung absolute không đòi chiều cao nào. Thiếu chỗ thì hàng chứa hình không xếp vừa sau vạch rỗng, bị đẩy sang cột
 * bên phải và khuất hẳn, thay vì bị cắt nửa chừng hay đè lên bong bóng.
 */
export function Stage(props: StageProps) {
  const { icon: Icon, tone } = lookOf(props)
  return (
    <div aria-hidden="true" className="relative flex-1">
      <div className="absolute inset-0 flex flex-col flex-wrap content-start justify-center overflow-hidden">
        <div className="h-px w-full" />
        <div className="flex h-28 w-full items-center justify-center">
          <div className={`relative flex size-20 items-center justify-center rounded-full transition-colors duration-200 ${tone}`}>
            <Icon className="size-8" />
          </div>
        </div>
      </div>
    </div>
  )
}
