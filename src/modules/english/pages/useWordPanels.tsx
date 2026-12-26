/** Hộp chi tiết một từ và form thêm, sửa từ: dùng chung cho hai trang của kho từ. */
import { useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import { WordDialog } from '@/modules/english/components/WordDialog'
import { WordFormDialog } from '@/modules/english/components/WordFormDialog'
import { wordStatus } from '@/modules/english/domain/schedule'
import { OWN_TOPIC_ID, type Progress, type Word } from '@/modules/english/domain/types'
import { checkOwnWord, toOwnWord, type OwnWordErrors, type OwnWordInput } from '@/modules/english/domain/words'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { useToday } from '@/modules/english/hooks/useToday'
import { englishStore } from '@/modules/english/storage'
import { formatIsoDate, todayIsoDate } from '@/shared/lib/date'
import { newId } from '@/shared/lib/id'

function statusText(progress: Progress | undefined, today: string, topicOff: boolean): string {
  if (!progress) return topicOff ? 'Chưa học. Chủ đề này đang tắt nên bài học chưa lấy.' : 'Chưa học'
  if (progress.status === 'known') return 'Bạn đã biết từ này, bài học bỏ qua nó'
  const label = wordStatus(progress) === 'mastered' ? 'Đã thuộc' : 'Đang học'
  const when = progress.due <= today ? 'cần ôn hôm nay' : `ôn lại ngày ${formatIsoDate(progress.due, 'short')}`
  return `${label}, ${when}`
}

interface Form {
  /** Sinh sẵn lúc mở form: bấm Lưu hai lần cũng chỉ ra một từ. */
  id: string
  isNew: boolean
  open: boolean
  values: OwnWordInput
  errors: OwnWordErrors
}

export function useWordPanels(words: readonly Word[]): {
  openWord: (id: string) => void
  openAdd: () => void
  panels: ReactNode
} {
  const { progress, settings } = useEnglishState()
  const today = useToday()
  const { supported, speak } = useSpeech()
  const [detail, setDetail] = useState<{ id: string; open: boolean } | null>(null)
  const [form, setForm] = useState<Form | null>(null)

  const word = detail ? words.find((item) => item.id === detail.id) : undefined
  const entry = word ? progress[word.id] : undefined
  const own = word?.topicId === OWN_TOPIC_ID

  const closeDetail = () => setDetail((current) => current && { ...current, open: false })

  const openForm = (source?: Word) => {
    closeDetail()
    setForm({
      id: source?.id ?? newId(),
      isNew: !source,
      open: true,
      errors: {},
      values: {
        en: source?.en ?? '',
        vi: source?.vi ?? '',
        example: source?.example ?? '',
        exampleVi: source?.exampleVi ?? '',
      },
    })
  }

  const submit = () => {
    if (!form?.open) return
    const errors = checkOwnWord(form.values, words, form.id)
    if (Object.keys(errors).length > 0) {
      setForm({ ...form, errors })
      return
    }
    englishStore.saveWord(toOwnWord(form.values, form.id))
    setForm({ ...form, open: false })
    toast.success(form.isNew ? 'Đã thêm từ' : 'Đã lưu từ')
  }

  // Một lần chạm xóa sạch mức nhớ đã gây dựng nhiều ngày: cho lấy lại, như khi xóa từ.
  const change = (id: string, next: Progress | null, message: string) => {
    const before = englishStore.getState().progress[id] ?? null
    englishStore.setProgress(id, next)
    closeDetail()
    toast(message, { action: { label: 'Hoàn tác', onClick: () => englishStore.setProgress(id, before) } })
  }

  const remove = (id: string) => {
    const removed = englishStore.removeWord(id)
    setDetail(null)
    if (removed) {
      toast('Đã xóa từ', { action: { label: 'Hoàn tác', onClick: () => englishStore.restoreWord(removed) } })
    }
  }

  const panels = (
    <>
      {detail && word && (
        <WordDialog
          open={detail.open}
          onOpenChange={(open) => !open && closeDetail()}
          word={word}
          statusText={statusText(entry, today, settings.disabledTopics.includes(word.topicId))}
          onSpeak={supported ? () => speak(word.en) : undefined}
          onSkip={
            entry?.status === 'known'
              ? undefined
              : () => change(word.id, { status: 'known', since: todayIsoDate() }, 'Đã bỏ qua từ này')
          }
          onRelearn={entry ? () => change(word.id, null, 'Đã đưa từ này về chưa học') : undefined}
          onEdit={own ? () => openForm(word) : undefined}
          onDelete={own ? () => remove(word.id) : undefined}
        />
      )}
      {form && (
        <WordFormDialog
          open={form.open}
          onOpenChange={(open) => !open && setForm({ ...form, open: false })}
          title={form.isNew ? 'Thêm từ' : 'Sửa từ'}
          values={form.values}
          errors={form.errors}
          onChange={(patch) => setForm({ ...form, values: { ...form.values, ...patch }, errors: {} })}
          onSubmit={submit}
        />
      )}
    </>
  )

  return { openWord: (id) => setDetail({ id, open: true }), openAdd: () => openForm(), panels }
}
