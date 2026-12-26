import { CheckIcon, CloudUploadIcon, HardDriveIcon } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { JOURNAL_BLOCKS, JOURNAL_DRAFT } from '@/app/dev/mockups/journalFixtures'
import { JournalDate, JournalHeader, SavedPage } from '@/app/dev/mockups/JournalParts'
import { Notice } from '@/shared/ui/Notice'
import { PageBody } from '@/shared/ui/PageBody'
import { Spinner } from '@/shared/ui/Spinner'
import { BottomBar } from '@/shared/ui/StickyBar'
import { Button } from '@/shared/ui/button'
import { Textarea } from '@/shared/ui/textarea'

export type JournalWriteVariant = 'connected' | 'connect' | 'error'

/**
 * Phương án A, "trang sổ": phần đã lưu là một trang giấy có ghi giờ, bên dưới là ô viết rộng, nút Lưu ở chân màn hình.
 * Bấm thử được: Lưu, Kết nối, Ngắt kết nối (không gọi Google).
 */
export function JournalWriteMockup({ variant = 'connected' }: { variant?: JournalWriteVariant }) {
  const [connected, setConnected] = useState(variant !== 'connect')
  const [blocks, setBlocks] = useState(JOURNAL_BLOCKS)
  const [text, setText] = useState(variant === 'connect' ? '' : JOURNAL_DRAFT)
  const [saving, setSaving] = useState(false)
  const [failed, setFailed] = useState(variant === 'error')

  function save() {
    if (!connected) {
      setConnected(true)
      return
    }
    setFailed(false)
    setSaving(true)
    window.setTimeout(() => {
      setBlocks((current) => [...current, { time: '17:20', text: text.trim() }])
      setText('')
      setSaving(false)
      toast.success('Đã lưu vào Drive')
    }, 900)
  }

  return (
    <>
      <JournalHeader connected={connected} onDisconnect={() => setConnected(false)} />
      <PageBody padBottom className="flex flex-col gap-4 pt-3">
        <JournalDate />

        {connected ? (
          <SavedPage blocks={blocks} />
        ) : (
          <div className="rounded-xl border border-border bg-card p-4 shadow-xs">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary-soft-foreground">
                <HardDriveIcon className="size-5" />
              </span>
              <div>
                <p className="text-body font-semibold">Lưu vào Drive của bạn</p>
                <p className="mt-0.5 text-small text-muted-foreground">
                  Kết nối Google để lưu và đọc lại. Callone chỉ đụng được file do chính nó tạo.
                </p>
              </div>
            </div>
            <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => setConnected(true)}>
              Kết nối tài khoản Google
            </Button>
          </div>
        )}

        {failed && <Notice tone="danger">Chưa lưu được vì mất mạng. Chữ của bạn vẫn còn trong ô.</Notice>}

        <div>
          <Textarea
            value={text}
            onChange={(event) => setText(event.target.value)}
            disabled={saving}
            aria-label="Viết nhật ký"
            placeholder={connected ? 'Viết thêm…' : 'Hôm nay của bạn thế nào?'}
            className="min-h-36 rounded-xl p-4 leading-7 md:leading-7"
          />
          {text !== '' && (
            <p className="mt-2 flex items-center gap-1.5 px-1 text-caption text-muted-foreground">
              <CheckIcon className="size-3.5" aria-hidden="true" />
              Nháp đã giữ trên máy
            </p>
          )}
        </div>
      </PageBody>

      <BottomBar>
        <Button size="lg" className="w-full" disabled={saving || text.trim() === ''} onClick={save}>
          {saving ? <Spinner /> : <CloudUploadIcon />}
          {saving ? 'Đang lưu…' : !connected ? 'Kết nối và lưu' : failed ? 'Thử lưu lại' : 'Lưu vào Drive'}
        </Button>
      </BottomBar>
    </>
  )
}
