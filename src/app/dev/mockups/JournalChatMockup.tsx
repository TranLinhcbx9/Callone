import { ArrowUpIcon, CheckIcon } from 'lucide-react'
import { useState } from 'react'
import { JOURNAL_BLOCKS, JOURNAL_DRAFT } from '@/app/dev/mockups/journalFixtures'
import { JournalDate, JournalHeader } from '@/app/dev/mockups/JournalParts'
import { PageBody } from '@/shared/ui/PageBody'
import { BottomBar } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

/** Phương án B, "kiểu nhắn tin": các đoạn xếp theo dòng thời gian, ô viết nhỏ dính đáy như khung chat. */
export function JournalChatMockup() {
  const [blocks, setBlocks] = useState(JOURNAL_BLOCKS)
  const [text, setText] = useState(JOURNAL_DRAFT)

  function send() {
    setBlocks((current) => [...current, { time: '17:20', text: text.trim() }])
    setText('')
  }

  return (
    <>
      <JournalHeader connected />
      <PageBody padBottom className="flex flex-col gap-5 pt-3">
        <JournalDate />
        <ol className="ml-1.5 flex flex-col gap-4 border-l border-border pl-5">
          {blocks.map((block, index) => (
            <li key={index} className="relative">
              <span aria-hidden="true" className="absolute top-1 -left-[1.5625rem] size-2.5 rounded-full bg-primary" />
              <p className="tnum text-caption font-semibold text-muted-foreground">{block.time}</p>
              <p className="mt-1.5 rounded-xl rounded-tl-sm border border-border bg-card px-3.5 py-2.5 text-body leading-relaxed whitespace-pre-wrap shadow-xs">
                {block.text}
              </p>
            </li>
          ))}
        </ol>
      </PageBody>

      <BottomBar>
        <div className="flex-1">
          {text !== '' && (
            <p className="mb-1.5 flex items-center gap-1.5 px-1 text-caption text-muted-foreground">
              <CheckIcon className="size-3.5" aria-hidden="true" />
              Nháp đã giữ trên máy
            </p>
          )}
          <div className="flex items-end gap-2">
            <Textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              aria-label="Viết nhật ký"
              placeholder="Viết gì đó…"
              className="max-h-40 min-h-11 flex-1 rounded-2xl"
            />
            <Button
              size="icon-lg"
              className="rounded-full"
              aria-label="Lưu vào Drive"
              disabled={text.trim() === ''}
              onClick={send}
            >
              <ArrowUpIcon />
            </Button>
          </div>
        </div>
      </BottomBar>
    </>
  )
}
