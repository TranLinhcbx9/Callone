import { CheckIcon, XIcon } from 'lucide-react'
import type { CSSProperties, Ref } from 'react'
import '@/modules/english/motion.css'
import { Celebration } from '@/modules/english/components/Celebration'
import { ProgressRing } from '@/modules/english/components/ProgressRing'
import { SpeakButton } from '@/modules/english/components/SpeakButton'
import type { Phrase, Situation } from '@/modules/english/content/types'
import { Section } from '@/shared/ui/Section'

export interface TalkSummaryProps {
  correct: number
  total: number
  celebrate: boolean
  phrases: readonly Phrase[]
  tip: Situation['tip']
  speakingId: string | null
  /** Bỏ trống khi máy không đọc được. */
  onSpeak?: (phrase: Phrase) => void
  headingRef: Ref<HTMLHeadingElement>
}

const order = (index: number) => ({ '--i': index }) as CSSProperties

export function TalkSummary({ correct, total, celebrate, phrases, tip, speakingId, onSpeak, headingRef }: TalkSummaryProps) {
  return (
    <div className="flex flex-col gap-6">
      <div className="en-rise flex flex-col items-center gap-2 text-center">
        <div className="relative">
          <ProgressRing value={correct} max={total} size={112}>
            <span aria-hidden="true" className="tnum text-title font-semibold">
              {correct}/{total}
            </span>
          </ProgressRing>
          <Celebration active={celebrate} />
        </div>
        <h2 ref={headingRef} tabIndex={-1} className="text-title font-semibold outline-none">
          Xong hội thoại
        </h2>
        <p className="tnum text-small text-muted-foreground">
          Đáp đúng ngay {correct}/{total} lượt
        </p>
      </div>

      <div className="en-rise" style={order(1)}>
        <Section title="Câu đáng nhớ">
          <ul className="divide-y divide-border rounded-xl border border-border bg-card shadow-xs">
            {phrases.map((phrase) => (
              <li key={phrase.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <p lang="en" className="text-body font-medium break-words">
                    {phrase.en}
                  </p>
                  <p className="text-small text-muted-foreground">{phrase.vi}</p>
                  {phrase.note && <p className="mt-1 text-small text-foreground/80">{phrase.note}</p>}
                </div>
                {onSpeak && (
                  <SpeakButton label={`Nghe: ${phrase.en}`} speaking={speakingId === phrase.id} onClick={() => onSpeak(phrase)} />
                )}
              </li>
            ))}
          </ul>
        </Section>
      </div>

      <div className="en-rise" style={order(2)}>
        <Section title={`Mẹo: ${tip.title}`}>
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 shadow-xs">
            <p className="text-body">{tip.explain}</p>
            <div className="flex gap-2.5 rounded-lg bg-negative-soft px-3 py-2">
              <XIcon className="mt-0.5 size-5 shrink-0 text-negative" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-small font-medium text-negative">Hay nói</p>
                <p lang="en" className="text-body break-words">
                  {tip.wrong}
                </p>
              </div>
            </div>
            <div className="flex gap-2.5 rounded-lg bg-positive-soft px-3 py-2">
              <CheckIcon className="mt-0.5 size-5 shrink-0 text-positive" aria-hidden="true" />
              <div className="min-w-0">
                <p className="text-small font-medium text-positive">Nên nói</p>
                <p lang="en" className="text-body break-words">
                  {tip.right}
                </p>
              </div>
            </div>
          </div>
        </Section>
      </div>
    </div>
  )
}
