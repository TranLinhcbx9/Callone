import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Word } from '@/modules/english/domain/types'

/** Thẻ giới thiệu một từ mới: từ, nghe, nghĩa, câu ví dụ. */
export function IntroCard({ word, onSpeak }: { word: Word; onSpeak?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-border bg-card px-5 py-8 text-center shadow-xs">
      <p className="text-small font-medium text-muted-foreground">Từ mới</p>
      <p lang="en" className="text-display font-semibold break-words">
        {word.en}
      </p>
      {onSpeak && <SpeakButton onClick={onSpeak} />}
      <p className="text-title">{word.vi}</p>
      {word.example && (
        <div className="mt-3 w-full border-t border-border pt-4">
          <p lang="en" className="text-body">
            {word.example}
          </p>
          {word.exampleVi && <p className="mt-1 text-small text-muted-foreground">{word.exampleVi}</p>}
        </div>
      )}
    </div>
  )
}
