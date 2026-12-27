import { CheckIcon, RotateCcwIcon } from 'lucide-react'
import type { CSSProperties, Ref } from 'react'
import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase } from '@/modules/english/content/types'
import { cn } from '@/shared/lib/utils'

export interface LinesSummaryProps {
  phrases: readonly Phrase[]
  ratings: readonly (boolean | null)[]
  celebrate: boolean
  headingRef: Ref<HTMLHeadingElement>
  playingKey: string | null
  onSpeak?: (phrase: Phrase) => void
}

export function LinesSummary({ phrases, ratings, celebrate, headingRef, playingKey, onSpeak }: LinesSummaryProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="relative py-2 text-center">
        <Celebration active={celebrate} />
        <h2 ref={headingRef} tabIndex={-1} className="text-headline font-semibold outline-none">
          Xong {phrases.length} câu
        </h2>
      </div>
      <ul className="flex flex-col gap-2">
        {phrases.map((phrase, index) => {
          const good = ratings[index] === true
          return (
            <li
              key={phrase.id}
              className="en-rise flex items-center gap-3 rounded-xl border border-border bg-card py-2 pr-2 pl-3"
              style={{ '--i': index } as CSSProperties}
            >
              <span
                className={cn(
                  'flex size-7 shrink-0 items-center justify-center rounded-full',
                  good ? 'bg-positive-soft text-positive' : 'bg-warning-soft text-warning',
                )}
              >
                {good ? <CheckIcon className="size-4" aria-hidden="true" /> : <RotateCcwIcon className="size-4" aria-hidden="true" />}
                <span className="sr-only">{good ? 'Ổn rồi' : 'Cần luyện thêm'}</span>
              </span>
              <span lang="en" className="min-w-0 flex-1 text-body">
                {phrase.en}
              </span>
              {onSpeak && (
                <SpeakButton label="Nghe câu này" speaking={playingKey === phrase.id} onClick={() => onSpeak(phrase)} />
              )}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
