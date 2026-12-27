import { MessageCircleIcon } from 'lucide-react'

/** Đề của một câu hỏi: hoàn cảnh (nhỏ) và câu cần nói bằng tiếng Việt (lớn). */
export function Prompt({ cue, vi }: { cue: string; vi: string }) {
  return (
    <div className="flex flex-col items-center gap-3 text-center">
      <p className="inline-flex items-center gap-1.5 rounded-2xl bg-muted px-3 py-1 text-small text-muted-foreground">
        <MessageCircleIcon className="size-4 shrink-0" aria-hidden="true" />
        {cue}
      </p>
      <p className="text-headline font-semibold break-words">{vi}</p>
    </div>
  )
}
