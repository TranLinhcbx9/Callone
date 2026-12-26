import { BookOpenIcon, PlusIcon, SearchXIcon } from 'lucide-react'
import { useParams } from 'react-router'
import { WordList } from '@/modules/english/components/WordList'
import { TOPICS } from '@/modules/english/domain/bank'
import { wordStatus } from '@/modules/english/domain/schedule'
import { OWN_TOPIC_ID } from '@/modules/english/domain/types'
import { useAllWords, useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { englishPaths } from '@/modules/english/paths'
import { useWordPanels } from '@/modules/english/pages/useWordPanels'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { AppLink } from '@/shared/ui/AppLink'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

/** Các từ của một chủ đề, hoặc các từ người dùng tự thêm. */
export function WordListPage() {
  const { list = '' } = useParams()
  const own = list === OWN_TOPIC_ID
  const title = own ? 'Từ bạn thêm' : TOPICS.find((topic) => topic.id === list)?.title
  useDocumentTitle(title ?? 'Kho từ')

  const { progress, words: ownWords, settings } = useEnglishState()
  const words = useAllWords(ownWords)
  const { openWord, openAdd, panels } = useWordPanels(words)

  if (!title) {
    return (
      <>
        <PageHeader title="Kho từ" backHref={englishPaths.words()} />
        <PageBody>
          <EmptyState
            icon={<SearchXIcon />}
            title="Không có chủ đề này"
            action={
              <Button variant="outline" asChild>
                <AppLink href={englishPaths.words()}>Về kho từ</AppLink>
              </Button>
            }
          />
        </PageBody>
      </>
    )
  }

  const rows = words
    .filter((word) => word.topicId === list)
    .map((word) => ({ word, status: wordStatus(progress[word.id]) }))
  const learned = rows.filter((row) => row.status === 'learning' || row.status === 'mastered').length
  const enabled = !settings.disabledTopics.includes(list)

  const setEnabled = (next: boolean) => {
    const others = settings.disabledTopics.filter((id) => id !== list)
    englishStore.updateSettings({ disabledTopics: next ? others : [...others, list] })
  }

  return (
    <>
      <PageHeader
        title={title}
        subtitle={`${learned} đã học, ${rows.length} từ`}
        backHref={englishPaths.words()}
        actions={
          own && (
            <Button variant="ghost" size="icon-lg" aria-label="Thêm từ" onClick={openAdd}>
              <PlusIcon />
            </Button>
          )
        }
      />
      <PageBody className="flex flex-col gap-4">
        {!own && (
          <label className="flex min-h-12 items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 text-body shadow-xs">
            <Checkbox checked={enabled} onCheckedChange={(checked) => setEnabled(checked === true)} />
            Lấy từ mới từ chủ đề này
          </label>
        )}
        {rows.length > 0 ? (
          <WordList label={title} rows={rows} onSelect={openWord} />
        ) : (
          <EmptyState
            icon={<BookOpenIcon />}
            title="Chưa có từ nào"
            description="Gặp từ mới ở đâu thì thêm vào đây, bài học sẽ ưu tiên những từ này."
            action={<Button onClick={openAdd}>Thêm từ</Button>}
          />
        )}
      </PageBody>
      {panels}
    </>
  )
}
