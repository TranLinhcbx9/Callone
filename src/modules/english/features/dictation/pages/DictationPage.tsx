import { SearchXIcon, VolumeXIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type MouseEvent, type ReactNode } from 'react'
import { useParams } from 'react-router'
import { ExitLink } from '@/modules/english/components/ExitLink'
import { LessonShell } from '@/modules/english/components/LessonShell'
import { ConfirmDialog } from '@/modules/english/features/dictation/components/ConfirmDialog'
import { FixView } from '@/modules/english/features/dictation/components/FixView'
import { IntroView } from '@/modules/english/features/dictation/components/IntroView'
import { LineView, type LineItem } from '@/modules/english/features/dictation/components/LineView'
import { ResultView } from '@/modules/english/features/dictation/components/ResultView'
import { WholeView } from '@/modules/english/features/dictation/components/WholeView'
import { findScene } from '@/modules/english/features/dictation/content'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { dictationSlice, finishScene, saveDraft, saveMode } from '@/modules/english/features/dictation/data/dictation'
import { grade, isFull, looksVietnamese, markSummary, typedByLine, type Grade } from '@/modules/english/features/dictation/domain/align'
import {
  checkLine,
  checkPassage,
  fits,
  giveUpLine,
  isBlank,
  newDraft,
  nextLine,
  revealOpen,
  setLineText,
  setPassage,
  summarize,
  type Draft,
  type Mode,
} from '@/modules/english/features/dictation/domain/draft'
import { useDraft } from '@/modules/english/features/dictation/hooks/useDraft'
import { useScenePlayer } from '@/modules/english/features/dictation/hooks/useScenePlayer'
import { dictationPaths } from '@/modules/english/features/dictation/paths'
import { useEnglishState } from '@/modules/english/hooks/useEnglishStore'
import { useSlice } from '@/modules/english/hooks/useSlice'
import { useSpeech } from '@/modules/english/hooks/useSpeech'
import { useTapGuard } from '@/modules/english/hooks/useTapGuard'
import { englishStore } from '@/modules/english/storage'
import { useDocumentTitle } from '@/shared/hooks/useDocumentTitle'
import { todayIsoDate } from '@/shared/lib/date'
import { Button } from '@/shared/ui/button'
import { EmptyState } from '@/shared/ui/EmptyState'
import { PageBody } from '@/shared/ui/PageBody'
import { PageHeader } from '@/shared/ui/PageHeader'

const TITLE = 'Nghe chép'

export function DictationPage() {
  const { id = '' } = useParams()
  const scene = findScene(id)
  const { supported } = useSpeech()
  useDocumentTitle(scene?.title ?? TITLE)

  if (!scene || !supported) {
    return (
      <>
        <PageHeader title={TITLE} backHref={dictationPaths.list()} />
        <PageBody>
          <EmptyState
            icon={scene ? <VolumeXIcon /> : <SearchXIcon />}
            title={scene ? 'Máy này không đọc được tiếng Anh' : 'Không tìm thấy cảnh này'}
            description={scene ? 'Nghe chép cần giọng đọc của máy. Bạn thử mở bằng trình duyệt khác.' : undefined}
            action={
              <ExitLink href={dictationPaths.list()} variant="outline">
                Về danh sách
              </ExitLink>
            }
          />
        </PageBody>
      </>
    )
  }

  return <Lesson key={scene.id} scene={scene} />
}

type Phase = 'intro' | 'whole' | 'fix' | 'line' | 'result' | 'redo'

type Confirm = { kind: 'restart' } | { kind: 'reveal' } | { kind: 'mode'; mode: Mode }

interface Result {
  first: number | null
  final: number | null
  /** Chữ của người học theo câu, '' là chưa chép. */
  texts: readonly string[]
}

/** Bản nháp còn dùng được của cảnh, đọc một lần lúc mở trang. */
function savedDraft(scene: Scene): Draft | null {
  const draft = dictationSlice.get().drafts[scene.id]
  return draft && fits(draft, scene.rev, scene.lines.length) ? draft : null
}

function Lesson({ scene }: { scene: Scene }) {
  const count = scene.lines.length
  const en = useMemo(() => scene.lines.map((line) => line.en), [scene])
  const names = useMemo(() => [scene.cast.f, scene.cast.m], [scene])
  const allItems = useMemo<readonly LineItem[]>(() => scene.lines.map((line, index) => ({ line, index })), [scene])

  const [initial] = useState(() => savedDraft(scene))
  const { draft, change, saved, close } = useDraft(scene.id, initial)
  const { mode: lastMode } = useSlice(dictationSlice)
  const { settings } = useEnglishState()
  const player = useScenePlayer(scene.lines)

  const [phase, setPhase] = useState<Phase>('intro')
  /** Chữ ở lần chấm gần nhất theo câu. Dấu chấm tính từ đây nên đứng yên khi đang gõ. */
  const [checked, setChecked] = useState<readonly (string | undefined)[]>([])
  const [attempt, setAttempt] = useState(0)
  const [hint, setHint] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const [announce, setAnnounce] = useState('')
  /** Giữ lại câu hỏi khi hộp đang đóng, để chữ không đổi giữa chừng. */
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [asking, setAsking] = useState(false)
  const [result, setResult] = useState<Result>({ first: null, final: null, texts: [] })
  /** Lượt chép lại các câu chưa trọn: chỉ nằm trong bộ nhớ. */
  const [redo, setRedo] = useState<{ draft: Draft; items: readonly LineItem[] } | null>(null)

  const headingRef = useRef<HTMLHeadingElement>(null)
  const fieldRef = useRef<HTMLTextAreaElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)

  const mode = draft?.mode ?? lastMode
  const pending = draft !== null && !isBlank(draft)
  const redoing = phase === 'redo' && redo !== null
  const items = redoing ? redo.items : allItems
  const lineDraft = redoing ? redo.draft : draft

  const grades = useMemo(
    () => items.map((item, i) => (checked[i] === undefined ? null : grade([item.line.en], checked[i], names))),
    [items, checked, names],
  )
  const resultGrades = useMemo(
    () => scene.lines.map((line, i) => (result.texts[i]?.trim() ? grade([line.en], result.texts[i], names) : null)),
    [scene, result.texts, names],
  )
  const unfinished = resultGrades.flatMap((item, i) => (item && isFull(item) ? [] : [i]))

  const current = lineDraft?.line ?? 0
  const currentGrade = grades[current]
  const closed = Boolean(lineDraft?.revealed.includes(current) || (currentGrade && isFull(currentGrade)))

  // Nháp của bản cũ (rev khác) không mở được nữa.
  useEffect(() => {
    if (!initial && dictationSlice.get().drafts[scene.id]) saveDraft(scene.id, null)
  }, [initial, scene.id])

  useEffect(() => {
    if (phase !== 'intro') headingRef.current?.focus({ preventScroll: true })
  }, [phase])

  const ignoreTap = useTapGuard(`${phase}:${current}:${closed}`)
  // Chỉ chặn các nút làm đổi màn: ‹ › và nút nghe vẫn được bấm liên tiếp.
  const dropEarlyTap = (event: MouseEvent) => {
    if (!(event.target as Element).closest('[data-guard], [data-guard-area] button, [data-guard-area] a')) return
    if (!ignoreTap(event)) return
    event.preventDefault()
    event.stopPropagation()
  }

  const gradeLine = (index: number, text: string) => grade([en[index]!], text, names)

  const report = (list: readonly Grade[]) => {
    setAttempt((n) => n + 1)
    const errors = markSummary(list.flatMap((item) => item.marks))
    setAnnounce(list.every(isFull) ? 'Đúng hết' : `Còn ${errors}`)
  }

  const resetMarks = () => {
    setHint(false)
    setBlocked(false)
    setAnnounce('')
  }

  /** Đọc câu mới ngay trong cú chạm, nếu người học bật đọc to. */
  const readNew = (index: number) => {
    player.unlock()
    if (settings.autoSpeak) player.playLine(index)
    else player.stop()
  }

  /** Gọi đúng một lần, ngay khi câu chưa chốt cuối cùng được chốt. */
  const finish = (next: Draft) => {
    const summary = summarize(next, en, names)
    const today = todayIsoDate()
    change(next, 'soon')
    close()
    finishScene(scene.id, summary.firstPercent, today)
    if (summary.studyDay) englishStore.recordDay(today)
    // Xem đáp án trước khi chấm: vẫn cho thấy phần đã gõ của từng câu.
    const unchecked = next.mode === 'whole' && next.first.length === 0
    const texts = unchecked ? typedByLine(grade(en, next.passage, names), count) : next.lines
    setResult({ first: summary.firstPercent, final: summary.finalPercent, texts: en.map((_, i) => texts[i] ?? '') })
  }

  const showResult = () => {
    player.stop()
    setPhase('result')
  }

  const begin = () => {
    saveMode(mode)
    change(newDraft(scene.rev, mode, count), 'soon')
    setChecked([])
    resetMarks()
    player.stop()
    player.unlock()
    if (mode === 'whole') return setPhase('whole')
    setPhase('line')
    readNew(0)
  }

  const resume = () => {
    if (!draft) return
    player.stop()
    player.unlock()
    resetMarks()
    const texts = draft.first.length === 0 ? [] : draft.mode === 'whole' ? draft.lines : draft.lines.slice(0, draft.first.length)
    setChecked(texts)
    const done = en.every((_, i) => draft.revealed.includes(i) || (texts[i] !== undefined && isFull(gradeLine(i, texts[i]))))
    if (done) {
      finish(draft)
      return showResult()
    }
    if (draft.mode === 'whole') return setPhase(draft.first.length === 0 ? 'whole' : 'fix')
    setPhase('line')
    if (!draft.revealed.includes(draft.line)) readNew(draft.line)
  }

  const checkWhole = () => {
    if (!draft?.passage.trim()) return
    if (looksVietnamese(draft.passage)) return setBlocked(true)
    const next = checkPassage(draft, en, names)
    const list = en.map((_, i) => gradeLine(i, next.lines[i]!))
    setChecked(next.lines)
    report(list)
    setBlocked(false)
    player.stop()
    if (list.every(isFull)) {
      finish(next)
      return showResult()
    }
    change(next, 'now')
    setPhase('fix')
  }

  const checkFix = () => {
    if (!draft) return
    if (draft.lines.some((text, i) => looksVietnamese(text) && !isFull(gradeLine(i, checked[i] ?? '')))) return setBlocked(true)
    const list = en.map((_, i) => gradeLine(i, draft.lines[i]!))
    setChecked(draft.lines)
    report(list)
    setBlocked(false)
    if (list.every(isFull)) {
      finish(draft)
      return showResult()
    }
    change(draft, 'now')
    bodyRef.current?.scrollTo({ top: 0 })
  }

  const revealAll = () => {
    if (!draft) return
    const open = en.flatMap((_, i) => (grades[i] && isFull(grades[i]) ? [] : [i]))
    finish(revealOpen(draft, open))
    showResult()
  }

  const setLineDraft = (next: Draft, when: 'soon' | 'now') => {
    if (redoing) setRedo({ ...redo, draft: next })
    else change(next, when)
  }

  const checkCurrent = () => {
    if (!lineDraft) return
    const text = lineDraft.lines[current] ?? ''
    if (!text.trim()) return
    if (looksVietnamese(text)) return setBlocked(true)
    const next = checkLine(lineDraft, current)
    const item = gradeLine(items[current]!.index, text)
    const texts = [...checked]
    texts[current] = text
    setChecked(texts)
    report([item])
    setBlocked(false)
    if (!redoing && isFull(item) && current === items.length - 1) finish(next)
    else setLineDraft(next, 'now')
  }

  const giveUp = () => {
    if (!lineDraft) return
    const next = giveUpLine(lineDraft, current)
    setBlocked(false)
    setAnnounce('Đã hiện đáp án')
    if (!redoing && current === items.length - 1) finish(next)
    else setLineDraft(next, 'now')
  }

  const goNext = () => {
    if (!lineDraft) return
    const next = nextLine(lineDraft)
    setLineDraft(next, 'now')
    resetMarks()
    readNew(items[next.line]!.index)
    // Focus ngay trong cú chạm thì iPhone mới giữ bàn phím.
    fieldRef.current?.focus()
  }

  const startRedo = () => {
    const chosen = unfinished.map((i) => allItems[i]!)
    setRedo({ draft: newDraft(scene.rev, 'line', chosen.length), items: chosen })
    setChecked([])
    resetMarks()
    setPhase('redo')
    readNew(chosen[0]!.index)
  }

  const showLineResults = () => {
    if (redoing) {
      const texts = [...result.texts]
      redo.items.forEach((item, i) => {
        texts[item.index] = redo.draft.lines[i] ?? ''
      })
      setResult({ ...result, texts })
    }
    showResult()
  }

  const ask = (next: Confirm) => {
    setConfirm(next)
    setAsking(true)
  }

  const changeMode = (next: Mode) => {
    if (next === mode) return
    if (pending) return ask({ kind: 'mode', mode: next })
    change(null, 'now')
    saveMode(next)
  }

  const accept = () => {
    if (!confirm) return
    if (confirm.kind === 'reveal') revealAll()
    else {
      saveMode(confirm.kind === 'mode' ? confirm.mode : mode)
      change(null, 'now')
    }
  }

  const askReveal = () => ask({ kind: 'reveal' })
  const shell = { title: scene.title, backHref: dictationPaths.list() }
  let screen: ReactNode = null

  if (phase === 'intro') {
    screen = (
      <LessonShell
        key={phase}
        {...shell}
        footer={
          <div className="flex gap-2" data-guard-area="">
            {pending ? (
              <>
                <Button type="button" variant="outline" size="lg" onClick={() => ask({ kind: 'restart' })}>
                  Làm lại từ đầu
                </Button>
                <Button type="button" size="lg" className="flex-1" onClick={resume}>
                  Chép tiếp
                </Button>
              </>
            ) : (
              <Button type="button" size="lg" className="w-full" onClick={begin}>
                Bắt đầu chép
              </Button>
            )}
          </div>
        }
      >
        <IntroView scene={scene} player={player} mode={mode} onMode={changeMode} headingRef={headingRef} />
      </LessonShell>
    )
  } else if (phase === 'whole' && draft) {
    screen = (
      <LessonShell key={phase} {...shell}>
        <WholeView
          scene={scene}
          player={player}
          passage={draft.passage}
          onPassage={(text) => change(setPassage(draft, text), 'soon')}
          saved={saved}
          blocked={blocked}
          onCheck={checkWhole}
          onReveal={askReveal}
          headingRef={headingRef}
        />
      </LessonShell>
    )
  } else if (phase === 'fix' && draft) {
    screen = (
      <LessonShell key={phase} {...shell} bodyRef={bodyRef}>
        <FixView
          scene={scene}
          player={player}
          texts={draft.lines}
          // Màn sửa chỉ mở sau lần chấm đầu, nên câu nào cũng đã có dấu.
          grades={grades as readonly Grade[]}
          attempt={attempt}
          hint={hint}
          blocked={blocked}
          onHint={() => setHint(!hint)}
          onText={(index, text) => change(setLineText(draft, index, text), 'soon')}
          onCheck={checkFix}
          onReveal={askReveal}
          headingRef={headingRef}
        />
      </LessonShell>
    )
  } else if ((phase === 'line' || phase === 'redo') && lineDraft) {
    screen = (
      <LessonShell key={phase} {...shell} subtitle={`${current + 1}/${items.length}`} done={current + (closed ? 1 : 0)} total={items.length}>
        <LineView
          cast={scene.cast}
          items={items}
          player={player}
          current={current}
          revealed={lineDraft.revealed}
          texts={lineDraft.lines}
          grades={grades}
          attempt={attempt}
          hint={hint}
          blocked={blocked}
          fieldRef={fieldRef}
          onHint={() => setHint(!hint)}
          onText={(text) => setLineDraft(setLineText(lineDraft, current, text), 'soon')}
          onCheck={checkCurrent}
          onGiveUp={giveUp}
          onNext={goNext}
          onResults={showLineResults}
          headingRef={headingRef}
        />
      </LessonShell>
    )
  } else if (phase === 'result') {
    screen = (
      <LessonShell
        key={phase}
        {...shell}
        footer={
          <div className="flex flex-col gap-2" data-guard-area="">
            {unfinished.length > 0 && (
              <Button type="button" size="lg" className="w-full" onClick={startRedo}>
                Chép lại {unfinished.length} câu chưa trọn
              </Button>
            )}
            <ExitLink href={dictationPaths.list()} variant={unfinished.length > 0 ? 'outline' : 'default'} className="w-full">
              Về danh sách
            </ExitLink>
          </div>
        }
      >
        <ResultView scene={scene} player={player} first={result.first} final={result.final} grades={resultGrades} headingRef={headingRef} />
      </LessonShell>
    )
  }

  return (
    <div onClickCapture={dropEarlyTap}>
      {/* Nằm ngoài phần dựng lại theo màn, để trình đọc màn hình không bỏ lỡ lời báo. */}
      <p role="status" className="sr-only">
        <span key={attempt}>{announce}</span>
      </p>
      {screen}
      <ConfirmDialog
        open={asking}
        title={confirm?.kind === 'reveal' ? 'Xem đáp án?' : 'Xóa bản chép đang dở?'}
        description={
          confirm?.kind === 'reveal'
            ? 'Các câu chưa trọn sẽ hiện đáp án và không sửa được nữa.'
            : 'Chữ bạn đã chép ở cảnh này sẽ mất.'
        }
        confirmLabel={confirm?.kind === 'reveal' ? 'Xem đáp án' : 'Xóa và làm lại'}
        destructive={confirm?.kind !== 'reveal'}
        onConfirm={accept}
        onClose={() => setAsking(false)}
      />
    </div>
  )
}
