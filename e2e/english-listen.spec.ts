import { expect, test, type Page } from '@playwright/test'
import { wordsOf } from '@/modules/english/domain/tiles'
import { todayIsoDate } from '@/shared/lib/date'
import { fakeSpeech, seedEnglish, watchProblems } from './support/english'

// Luyện nghe qua giao diện thật, máy đọc được thay bằng bản giả. Không cần mạng hay Supabase.

let problems: string[] = []

test.beforeEach(async ({ page }) => {
  // Máy đã thuộc một tài khoản (không có phiên nên không đồng bộ): tiến độ mới được lưu xuống máy.
  await page.addInitScript(() => {
    // Script này chạy cả ở trang trống (bấm Back hết lịch sử), nơi không được đụng localStorage.
    if (location.protocol.startsWith('http')) localStorage.setItem('callone:account:owner', '"e2e"')
  })
  problems = watchProblems(page)
})

test.afterEach(() => expect(problems).toEqual([]))

// App bỏ qua cú chạm đến quá sát lần đổi màn (bấm đúp). Test nghỉ một nhịp như người thật.
const PAUSE = 400
const GIVE_UP = 'Chịu, xem đáp án'

type Speech = Awaited<ReturnType<typeof fakeSpeech>>
type How = 'right' | 'wrong' | 'give-up'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const question = (page: Page) => page.getByTestId('listen-question')
const explanation = (page: Page) => page.getByTestId('listen-explanation')
const options = (page: Page) => page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button')
const result = (page: Page) => page.getByRole('heading', { name: 'Xong lượt nghe' })
const counter = (page: Page, n: number) => page.getByText(`${n}/10`, { exact: true })

async function tap(page: Page, name: string) {
  await page.waitForTimeout(PAUSE)
  await button(page, name).click()
}

async function stored<T>(page: Page, key: string): Promise<T | null> {
  return page.evaluate((name) => JSON.parse(localStorage.getItem(`callone:english:${name}`) ?? 'null') as never, key)
}

const missed = async (page: Page) => (await stored<{ missed: string[] }>(page, 'listen'))?.missed ?? []

async function startRound(page: Page) {
  await button(page, 'Bắt đầu').click()
  await expect(counter(page, 1)).toBeVisible()
}

async function openRound(page: Page) {
  await page.goto('/english/listen')
  await startRound(page)
}

/** Bấm loa để biết máy đang đọc câu nào: người chơi cũng chỉ biết qua tai. */
async function heard(page: Page, speech: Speech): Promise<string> {
  await button(page, 'Nghe câu đang hỏi').click()
  return (await speech.spoken()).at(-1)!
}

/** Trả lời câu đang hỏi, chưa bấm "Tiếp tục". Trả về id, loại và câu máy đọc. */
async function answer(page: Page, speech: Speech, how: How = 'right') {
  const id = (await question(page).getAttribute('data-question'))!
  const kind = (await question(page).getAttribute('data-kind'))!
  const sentence = await heard(page, speech)

  if (how === 'give-up') {
    await tap(page, GIVE_UP)
  } else if (kind === 'pair') {
    await expect(options(page)).toHaveCount(2)
    const labels = await options(page).allInnerTexts()
    const index = labels.findIndex((label) => (label.trim() === sentence) === (how === 'right'))
    await page.waitForTimeout(PAUSE)
    await options(page).nth(index).click()
  } else {
    const tray = page.getByRole('group', { name: 'Các từ để ghép' })
    const words = wordsOf(sentence)
    // Sai: chỉ ghép một từ, chắc chắn không thành câu.
    for (const word of how === 'right' ? words : words.slice(-1)) {
      await tray.getByRole('button', { name: word, exact: true }).first().click()
    }
    await tap(page, 'Kiểm tra')
  }
  await expect(explanation(page)).toBeVisible()
  return { id, kind, sentence }
}

/** Làm các câu từ `from` tới `to` và bấm "Tiếp tục" sau từng câu. */
async function play(page: Page, speech: Speech, how: How = 'right', from = 1, to = 10) {
  const seen: string[] = []
  for (let n = from; n <= to; n++) {
    await expect(counter(page, n)).toBeVisible()
    seen.push((await answer(page, speech, how)).id)
    await tap(page, 'Tiếp tục')
  }
  return seen
}

test('từ trang chính: một lượt đúng hết, ghi ngày học ở câu thứ 10, tải lại vẫn còn', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page)
  await page.goto('/english')
  await page.getByRole('link', { name: /Luyện nghe/ }).click()
  await startRound(page)

  await play(page, speech, 'right', 1, 9)
  expect(await stored(page, 'days')).toBeNull()

  await answer(page, speech)
  // Ghi ngay lúc chấm câu cuối, chưa cần bấm "Tiếp tục".
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  await tap(page, 'Tiếp tục')

  await expect(result(page)).toBeVisible()
  await expect(page.getByText('Nghe ra ngay 10/10 câu')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Cần nghe lại' })).toHaveCount(0)

  await page.getByRole('link', { name: 'Về trang chính', exact: true }).click()
  const week = page.getByRole('img', { name: 'Tuần này đã học 1 ngày' })
  await expect(week).toBeVisible()
  await page.reload()
  await expect(week).toBeVisible()
  expect(await stored(page, 'progress')).toBeNull()
})

test('màn bắt đầu: "Nghe thử" đọc câu thử; vào lượt thì câu đầu tự đọc', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await page.goto('/english/listen')
  await button(page, 'Nghe thử').click()
  await expect.poll(() => speech.spoken()).toEqual(['Can you hear me?'])

  await startRound(page)
  await expect.poll(async () => (await speech.spoken()).length).toBe(2)
  const first = (await speech.spoken())[1]!
  await expect(options(page).filter({ hasText: first })).toHaveCount(1)
})

test('chọn sai: được giải thích, câu vào danh sách nghe lại, lượt vẫn đi tiếp', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await openRound(page)

  const { id, kind } = await answer(page, speech, 'wrong')
  expect(kind).toBe('pair')
  await expect(explanation(page)).toContainText('Chưa đúng')
  await expect(explanation(page)).toContainText('Chỗ khác nhau')
  await expect(page.getByText('Câu vừa đọc', { exact: true })).toBeVisible()
  await expect(page.getByText('Bạn đã chọn', { exact: true })).toBeVisible()
  expect(await missed(page)).toEqual([id])

  await tap(page, 'Tiếp tục')
  await expect(counter(page, 2)).toBeVisible()
  await expect(explanation(page)).toHaveCount(0)

  const second = await answer(page, speech, 'wrong')
  await expect(explanation(page)).toContainText('Chưa đúng')
  await expect(explanation(page)).toContainText(second.sentence)
  expect(await missed(page)).toEqual([id, second.id])
})

test('câu sai cũ được hỏi lại, đúng thì ra khỏi danh sách; id lạ được giữ', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page)
  await seedEnglish(page, { listen: { missed: ['pair/khong-con-nua', 'pair/cant-hear'] } })
  await openRound(page)

  const seen = await play(page, speech)
  expect(seen).toContain('pair/cant-hear')
  expect(await missed(page)).toEqual(['pair/khong-con-nua'])
})

test('chịu ở cả hai loại câu: hiện đáp án, tính là chưa nghe ra, chờ "Tiếp tục"', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await openRound(page)

  const pair = await answer(page, speech, 'give-up')
  expect(pair.kind).toBe('pair')
  await expect(explanation(page)).toContainText('Đáp án')
  await expect(explanation(page)).toContainText('Chỗ khác nhau')
  // Hai nút loa để so hai câu.
  await expect(page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button', { name: /^Nghe "/ })).toHaveCount(2)
  await page.waitForTimeout(1500)
  await expect(counter(page, 1)).toBeVisible()
  expect(await missed(page)).toEqual([pair.id])

  await tap(page, 'Tiếp tục')
  await expect(counter(page, 2)).toBeVisible()
  const dictation = await answer(page, speech, 'give-up')
  expect(dictation.kind).toBe('dictation')
  await expect(explanation(page)).toContainText('Đáp án')
  await expect(explanation(page)).toContainText(dictation.sentence)
  await expect(explanation(page).getByRole('button', { name: `Nghe "${dictation.sentence}"` })).toBeVisible()
  // Chưa ghép gì thì không còn dòng trống để so.
  await expect(page.getByRole('group', { name: 'Câu của bạn' })).toHaveCount(0)
  await page.waitForTimeout(1500)
  await expect(counter(page, 2)).toBeVisible()
  expect(await missed(page)).toEqual([pair.id, dictation.id])

  await tap(page, 'Tiếp tục')
  await expect(counter(page, 3)).toBeVisible()
})

test('chịu khi đang ghép dở: giữ phần đã ghép nhưng không báo là sai', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await openRound(page)
  await answer(page, speech, 'give-up')
  await tap(page, 'Tiếp tục')
  await expect(counter(page, 2)).toBeVisible()

  await page.getByRole('group', { name: 'Các từ để ghép' }).getByRole('button').first().click()
  await tap(page, GIVE_UP)
  await expect(explanation(page)).toContainText('Đáp án')
  await expect(page.getByTestId('listen-question')).not.toContainText('Chưa đúng')
  // Phần đã ghép còn trên màn hình để so, nhưng không bấm được nữa.
  await expect(page.locator('[inert] [data-tile^="line-"]')).toBeVisible()
})

test('bấm đúp "Tiếp tục" chỉ qua một bước; kết quả ở lại; lượt sau hỏi lại câu vừa sai', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page)
  await openRound(page)

  const doubleContinue = async () => {
    await page.waitForTimeout(PAUSE)
    await button(page, 'Tiếp tục').dblclick()
  }
  const first: string[] = []
  // Câu 2 sang câu 3: cú thứ hai rơi đúng vào nút "Chịu" của câu cặp.
  for (let n = 1; n <= 2; n++) {
    first.push((await answer(page, speech, 'give-up')).id)
    await doubleContinue()
    await expect(counter(page, n + 1)).toBeVisible()
    await page.waitForTimeout(PAUSE)
    await expect(explanation(page)).toHaveCount(0)
  }
  first.push(...(await play(page, speech, 'give-up', 3, 9)))
  first.push((await answer(page, speech, 'give-up')).id)
  await doubleContinue()
  await page.waitForTimeout(PAUSE)
  await expect(result(page)).toBeVisible()
  await expect(page).toHaveURL(/\/english\/listen$/)

  await expect(page.getByText('Nghe ra ngay 0/10 câu')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Cần nghe lại' }).getByRole('listitem')).toHaveCount(10)
  expect(await missed(page)).toEqual(first)

  await tap(page, 'Nghe tiếp')
  const second = await play(page, speech)
  // Ưu tiên bốn câu sai mới nhất.
  expect(second).toEqual(expect.arrayContaining(first.slice(-4)))
})

test('về trang chính rồi bấm Back không mở lại bài nghe', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page)
  await page.goto('/english')
  await page.getByRole('link', { name: /Luyện nghe/ }).click()
  await startRound(page)
  await play(page, speech, 'give-up')
  await page.getByRole('link', { name: 'Về trang chính', exact: true }).click()
  await expect(page).toHaveURL(/\/english$/)

  await page.goBack()
  await expect(page).not.toHaveURL(/english\/listen/)
})

test('máy đọc không bao giờ báo đọc xong: vẫn làm hết được lượt', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page, { silent: true })
  await openRound(page)
  await play(page, speech)
  await expect(result(page)).toBeVisible()
})

test('máy không đọc được: trang chính ẩn dòng, vào thẳng thì có đường ra', async ({ page }) => {
  await fakeSpeech(page, { missing: true })
  await page.goto('/english')
  await expect(page.getByRole('heading', { name: 'Học tiếng Anh' })).toBeVisible()
  await expect(page.getByRole('link', { name: /Luyện nghe/ })).toHaveCount(0)

  await page.goto('/english/listen')
  await expect(page.getByRole('heading', { name: 'Máy này không đọc được tiếng Anh' })).toBeVisible()
  await expect(button(page, 'Bắt đầu')).toHaveCount(0)
  await page.getByRole('link', { name: 'Về trang chính', exact: true }).click()
  await expect(page).toHaveURL(/\/english$/)
})

test('tắt đọc tự động: chỉ đọc khi chạm loa', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await seedEnglish(page, { settings: { newPerDay: 5, autoSpeak: false, disabledTopics: [] } })
  await openRound(page)

  await expect(page.getByText('Chạm loa để nghe')).toBeVisible()
  await page.waitForTimeout(PAUSE)
  expect(await speech.spoken()).toEqual([])

  await answer(page, speech, 'give-up')
  await tap(page, 'Tiếp tục')
  await expect(counter(page, 2)).toBeVisible()
  await page.waitForTimeout(PAUSE)
  expect(await speech.spoken()).toHaveLength(1)
})

test('giảm chuyển động: vẫn làm hết được lượt và thấy đủ giải thích', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const speech = await fakeSpeech(page)
  await openRound(page)
  await answer(page, speech)
  await expect(explanation(page)).toBeInViewport()
  await tap(page, 'Tiếp tục')
  await play(page, speech, 'right', 2)
  await expect(result(page)).toBeVisible()
})
