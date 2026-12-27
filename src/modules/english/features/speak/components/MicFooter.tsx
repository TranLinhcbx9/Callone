import { useEffect, useState, type Ref } from 'react'
import '@/modules/english/motion.css'
import { formatClock } from '@/modules/english/features/speak/components/clock'
import { DoneButton } from '@/modules/english/features/speak/components/DoneButton'
import { LevelMeter } from '@/modules/english/features/speak/components/LevelMeter'
import { Button } from '@/shared/ui/button'

export interface MicFooterProps {
  cue: string
  /** Đang chờ khung âm đầu tiên. */
  opening: boolean
  withMic: boolean
  meterRef: Ref<HTMLDivElement>
  doneRef: Ref<HTMLButtonElement>
  seconds: number
  nudge: boolean
  noisy: boolean
  started: boolean
  /** Câu mẫu đã mở, chỉ là chữ. */
  model: string | null
  onDone: () => void
  /** Ngoại lệ duy nhất được phát tiếng trong lượt: bỏ bản ghi dở, đóng micro rồi máy đọc lại. */
  onReplay?: () => void
  onRetake: () => void
  onShowModel: () => void
  onSkip?: () => void
  onBack?: () => void
  onNoMic: () => void
}

/** Sau chừng này mà micro chưa mở thì có thể máy đang hỏi quyền. */
const SLOW_OPEN_MS = 4000

function SlowOpening() {
  const [slow, setSlow] = useState(false)
  useEffect(() => {
    const timer = window.setTimeout(() => setSlow(true), SLOW_OPEN_MS)
    return () => window.clearTimeout(timer)
  }, [])
  return (
    <div className="flex h-16 flex-col items-center justify-center text-small text-muted-foreground">
      <p>Đang mở micro…</p>
      {slow && <p>Máy có thể đang hỏi quyền micro.</p>}
    </div>
  )
}

export function MicFooter(props: MicFooterProps) {
  const { cue, opening, withMic, model, onReplay, onSkip, onBack, onNoMic } = props
  const { meterRef, doneRef, seconds, nudge, noisy, started, onDone, onRetake, onShowModel } = props
  const skip = onSkip && (
    <Button type="button" variant="ghost" onClick={onSkip}>
      Bỏ qua lượt
    </Button>
  )
  const back = onBack && (
    <Button type="button" variant="ghost" onClick={onBack}>
      Về màn nghe lại
    </Button>
  )

  return (
    <div ref={meterRef} className="en-card-in flex flex-col gap-2 text-center">
      <div>
        {!opening && (
          <p className="text-small font-medium text-primary">{withMic ? 'Tới lượt bạn' : 'Nói to rồi bấm'}</p>
        )}
        <p className="text-headline font-semibold text-balance">{cue}</p>
      </div>

      {opening ? (
        <SlowOpening />
      ) : (
        withMic && (
          <>
            <LevelMeter />
            <p className="tnum flex items-center justify-center gap-1.5 text-small text-muted-foreground">
              <span aria-hidden="true" className="size-2 rounded-full bg-negative" />
              Đang ghi {seconds === 0 ? '0:00' : formatClock(seconds * 1000)}
            </p>
          </>
        )
      )}
      {!opening && noisy && (
        <p className="text-small text-muted-foreground">Xung quanh hơi ồn. Nói xong thì bấm Xong.</p>
      )}
      {!opening && !noisy && nudge && !started && (
        <p className="text-small text-muted-foreground">Bạn cứ nói, máy đang ghi</p>
      )}
      {model && (
        <p className="en-rise text-small text-muted-foreground">
          Mẫu: <span lang="en" className="font-medium text-foreground">{model}</span>
        </p>
      )}

      {!opening && <DoneButton ref={doneRef} label={withMic ? 'Xong' : 'Mình nói xong'} onClick={onDone} />}

      <div className="grid grid-cols-2 gap-1">
        {!opening && onReplay && (
          <Button type="button" variant="ghost" onClick={onReplay}>
            Nghe lại câu của máy
          </Button>
        )}
        {!opening && withMic && started && (
          <Button type="button" variant="ghost" onClick={onRetake}>
            Ghi lại từ đầu
          </Button>
        )}
        {!opening && !model && (
          <Button type="button" variant="ghost" onClick={onShowModel}>
            Xem câu mẫu
          </Button>
        )}
        {skip}
        {back}
        {withMic && (
          <Button type="button" variant="ghost" onClick={onNoMic}>
            Không ghi âm
          </Button>
        )}
      </div>
    </div>
  )
}
