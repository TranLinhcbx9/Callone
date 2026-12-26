import { PlusIcon, SearchXIcon } from 'lucide-react'
import { useState } from 'react'
import { WordList } from '@/modules/english/components/WordList'
import { BANK, TOPICS } from '@/modules/english/domain/bank'
import { wordStatus } from '@/modules/english/domain/schedule'
import { OWN_TOPIC_ID } from '@/modules/english/domain/types'
import { searchWords } from '@/modules/english/domain/words'
import { useAllWords, useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { englishPaths } from '@/modules/english/paths'
import { useWordPanels } from '@/modules/english/pages/useWordPanels'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { Input } from '@/shared/ui/input'
import { ListGroup, ListRow } from '@/shared/ui/ListRow'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'
import { Section } from '@/shared/ui/Section'

/** Gõ một chữ có thể ra cả trăm từ: chỉ vẽ chừng này, gõ thêm để lọc. */
const RESULT_LIMIT = 50

export function WordsPage() {
  useDocumentTitle('Kho từ')
  const { progress, words: own, settings } = useEnglishState()
  const words = useAllWords(own)
  const [query, setQuery] = useState('')
  const { openWord, openAdd, panels } = useWordPanels(words)
  const searching = query.trim() !== ''
  const results = searchWords(words, query)

  const topicLine = (topicId: string) => {
    const inTopic = BANK.filter((word) => word.topicId === topicId)
    const learned = inTopic.filter((word) => ['learning', 'mastered'].includes(wordStatus(progress[word.id]))).length
    const off = settings.disabledTopics.includes(topicId) ? ', tạm không lấy từ mới' : ''
    return `${learned}/${inTopic.length} từ đã học${off}`
  }

  return (
    <>
      <PageHeader
        title="Kho từ"
        backHref={englishPaths.home()}
        actions={
          <Button variant="ghost" size="icon-lg" aria-label="Thêm từ" onClick={openAdd}>
            <PlusIcon />
          </Button>
        }
      />
      <PageBody className="flex flex-col gap-6">
        <Input
          type="search"
          aria-label="Tìm từ hoặc nghĩa"
          placeholder="Tìm từ hoặc nghĩa"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          autoCapitalize="none"
          autoComplete="off"
        />

        {searching ? (
          results.length > 0 ? (
            <div className="flex flex-col gap-2">
              <WordList
                label="Kết quả tìm"
                rows={results.slice(0, RESULT_LIMIT).map((word) => ({ word, status: wordStatus(progress[word.id]) }))}
                onSelect={openWord}
              />
              {results.length > RESULT_LIMIT && (
                <p className="px-1 text-small text-muted-foreground">Còn nhiều kết quả, gõ thêm để lọc.</p>
              )}
            </div>
          ) : (
            <EmptyState compact icon={<SearchXIcon />} title="Không thấy từ nào khớp" />
          )
        ) : (
          <>
            <ListGroup>
              <ListRow
                href={englishPaths.list(OWN_TOPIC_ID)}
                title="Từ bạn thêm"
                subtitle={own.length > 0 ? `${own.length} từ` : 'Chưa có từ nào'}
                chevron
              />
            </ListGroup>
            <Section title="Chủ đề" count={TOPICS.length}>
              <ListGroup>
                {TOPICS.map((topic) => (
                  <ListRow
                    key={topic.id}
                    href={englishPaths.list(topic.id)}
                    title={topic.title}
                    subtitle={topicLine(topic.id)}
                    chevron
                  />
                ))}
              </ListGroup>
            </Section>
          </>
        )}
      </PageBody>
      {panels}
    </>
  )
}
