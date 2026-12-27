import { ChatBubble } from '@/modules/english/components/ChatBubble'
import { IconTile } from '@/modules/english/components/IconTile'
import { SITUATION_ICONS } from '@/modules/english/components/situationIcons'
import type { Situation } from '@/modules/english/content/types'
import { TakeBubble } from '@/modules/english/features/speak/components/TakeBubble'
import type { Check } from '@/modules/english/features/speak/components/checkState'
import type { TurnAnswers } from '@/modules/english/features/speak/content/types'
import type { TurnResult } from '@/modules/english/features/speak/domain/conversation'
import type { Take } from '@/modules/english/features/speak/domain/samples'

export interface TurnHistoryProps {
  situation: Situation
  answers: readonly TurnAnswers[]
  /** Lượt đang đứng; bằng số lượt nghĩa là đang ở câu kết. */
  current: number
  results: readonly (TurnResult | null)[]
  takes: readonly (Take | null)[]
  capped: ReadonlySet<number>
  /** Chữ máy nghe được, nếu người học bật. */
  checks: Readonly<Record<number, Check>>
  /** Nói liền mạch: dưới mỗi lượt đã xong có câu mẫu và hai cách nói khác. */
  flow: boolean
  openVi: ReadonlySet<string>
  onToggleVi: (key: string) => void
}

/**
 * Cuộc nói chuyện tới giờ. Cố ý không có nút loa hay nút phát nào: màn này hiện cả lúc micro mở.
 * Không phải role="log", để trình đọc màn hình không tự đọc vào micro.
 */
export function TurnHistory({
  situation,
  answers,
  current,
  results,
  takes,
  capped,
  checks,
  flow,
  openVi,
  onToggleVi,
}: TurnHistoryProps) {
  const { turns, closing } = situation
  const named = turns.findIndex((turn) => turn.partner)

  return (
    <div className="flex flex-1 flex-col">
      <div className="flex flex-1 flex-col items-center justify-center gap-3 pb-6 text-center">
        <IconTile icon={SITUATION_ICONS[situation.icon]} hue={situation.hue} />
        <p className="max-w-72 text-small text-muted-foreground">{situation.setting}</p>
      </div>
      <div role="group" aria-label="Cuộc nói chuyện" className="flex flex-col gap-4">
        {!turns[0]!.partner && (
          <p className="self-center rounded-full bg-muted px-3 py-1 text-small text-muted-foreground">Bạn mở lời trước</p>
        )}
        {turns.slice(0, current + 1).map((turn, index) => {
          const done = index < current
          const take = takes[index]
          const key = `partner-${index}`
          return (
            <div key={index} className="flex flex-col gap-3">
              {turn.partner && (
                <ChatBubble
                  side="them"
                  name={index === named ? situation.partnerName : undefined}
                  line={turn.partner}
                  showVi={openVi.has(key)}
                  onToggleVi={() => onToggleVi(key)}
                />
              )}
              {done && results[index] === 'recorded' && take && <TakeBubble take={take} capped={capped.has(index)} />}
              {done && results[index] === 'said' && (
                <p className="self-end text-small text-muted-foreground">Bạn đã nói</p>
              )}
              {done && results[index] === 'skipped' && (
                <p className="self-end text-small text-muted-foreground">Đã bỏ qua lượt</p>
              )}
              {done && checks[index]?.heard && <HeardLine check={checks[index]} />}
              {done && flow && (
                <div className="en-rise self-end text-right text-small text-muted-foreground">
                  <p>
                    Mẫu: <span lang="en" className="font-medium text-foreground">{turn.reply.en}</span>
                  </p>
                  <p>
                    Cũng được: <span lang="en">{answers[index]?.accept.slice(0, 2).join(' / ')}</span>
                  </p>
                </div>
              )}
            </div>
          )
        })}
        {closing && current >= turns.length && (
          <ChatBubble side="them" line={closing} showVi={openVi.has('closing')} onToggleVi={() => onToggleVi('closing')} />
        )}
      </div>
    </div>
  )
}

const VERDICTS = {
  match: { label: 'Đúng ý', tone: 'en-pop bg-positive-soft text-positive' },
  unsure: { label: 'Chưa chắc', tone: 'bg-muted text-muted-foreground' },
  no: { label: 'Có vẻ lệch ý', tone: 'bg-warning-soft text-warning' },
} as const

function HeardLine({ check }: { check: Check }) {
  const verdict = check.result && VERDICTS[check.result.verdict]
  return (
    <div className="en-rise flex flex-wrap items-center justify-end gap-2 self-end text-right text-small">
      <span>
        Máy nghe: <span lang="en" className="font-medium">{check.text}</span>
      </span>
      {verdict && <span className={`rounded-full px-2.5 py-0.5 ${verdict.tone}`}>{verdict.label}</span>}
    </div>
  )
}
