import '@/modules/english/motion.css'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase } from '@/modules/english/content/types'

export interface AnswerDetailsProps {
  phrase: Phrase
  onSpeak?: () => void
  speaking?: boolean
}

/** Câu tiếng Anh, nút nghe, ghi chú và cách nói khác. Dùng cho mặt sau thẻ lật và khung đáp án của ghép câu. */
export function AnswerDetails({ phrase, onSpeak, speaking }: AnswerDetailsProps) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p lang="en" className="text-headline font-semibold break-words">
        {phrase.en}
      </p>
      {onSpeak && <SpeakButton label="Nghe câu này" speaking={speaking} onClick={onSpeak} />}
      {phrase.note && <p className="text-small text-muted-foreground">{phrase.note}</p>}
      {phrase.alt && phrase.alt.length > 0 && (
        <div className="w-full border-t border-border pt-3">
          <p className="text-small text-muted-foreground">Nói thế này cũng được</p>
          {phrase.alt.map((alt) => (
            <p key={alt} lang="en" className="mt-1 text-body break-words">
              {alt}
            </p>
          ))}
        </div>
      )}
    </div>
  )
}

/** Đáp án hiện sau khi chấm câu ghép. Đúng hay sai đã được TileBuilder đọc lên, ở đây không nhắc lại. */
export function AnswerPanel({ caption, ...props }: AnswerDetailsProps & { caption?: string }) {
  return (
    <div className="en-rise flex flex-col gap-2 rounded-xl border border-border bg-card p-4 shadow-xs">
      {caption && <p className="text-center text-small font-medium text-muted-foreground">{caption}</p>}
      <AnswerDetails {...props} />
    </div>
  )
}
