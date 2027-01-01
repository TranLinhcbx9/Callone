import { expect, test, type Page } from '@playwright/test'
import { fakeSpeech, seedEnglish, watchProblems } from './support/english'
import { QUICK_PROMPTS, type QuickPrompt } from '@/modules/english/features/quick/content'
import { todayIsoDate } from '@/shared/lib/date'

// Phản xạ qua giao diện thật. Lượt chơi lấy câu ngẫu nhiên nên test đọc data-prompt rồi tra nội dung.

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

// App bỏ qua cú chạm ở khu chân đến quá sát lần đổi màn (bấm đúp). Người thật không bấm nhanh hơn thế.
const PAUSE = 400
const NO_AUTO_SPEAK = { newPerDay: 5, autoSpeak: false, disabledTopics: [] }

const byId = new Map(QUICK_PROMPTS.map((prompt) => [prompt.id, prompt]))
const question = (page: Page) => page.getByTestId('quick-question')
const options = (page: Page) => page.getByRole('group', { name: 'Câu đáp' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const homeRow = (page: Page) => page.getByRole('link', { name: /Phản xạ/ })
const finished = (page: Page) => page.getByRole('heading', { name: 'Xong lượt' })

const stored = (page: Page, key: string) =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(`callone:english:${name}`) ?? 'null') as unknown, key)

async function tap(page: Page, name: string) {
  await page.waitForTimeout(PAUSE)
  await button(page, name).click()
}

/** Vào từ dòng ở trang chính, như người dùng. */
async function open(page: Page) {
  await page.goto('/english')
  await homeRow(page).click()
  await expect(button(page, 'Bắt đầu')).toBeVisible()
}

async function start(page: Page) {
  await button(page, 'Bắt đầu').click()
  await expect(question(page)).toBeVisible()
}

async function current(page: Page): Promise<QuickPrompt> {
  return byId.get((await question(page).getAttribute('data-prompt'))!)!
}

const expectPhase = (page: Page, phase: 'listen' | 'answer' | 'feedback') =>
  expect(question(page)).toHaveAttribute('data-phase', phase)

const expectNumber = (page: Page, number: number) =>
  expect(question(page)).toHaveAttribute('aria-label', `Câu ${number} trên 10`)

/** Chọn câu đúng (hoặc câu sai đầu tiên) của câu đang hỏi. */
async function answer(page: Page, { wrong = false } = {}): Promise<QuickPrompt> {
  await expectPhase(page, 'answer')
  const prompt = await current(page)
  const en = wrong ? prompt.wrong[0].en : prompt.reply.en
  await page.waitForTimeout(PAUSE)
  await options(page).getByRole('button', { name: en, exact: true }).click()
  await expectPhase(page, 'feedback')
  return prompt
}

/** Làm đúng từ câu `from` tới hết lượt, trả các id đã gặp. */
async function finishRound(page: Page, from = 1): Promise<string[]> {
  const ids: string[] = []
  for (let number = from; number <= 10; number++) {
    await expectNumber(page, number)
    ids.push((await answer(page)).id)
    await tap(page, 'Tiếp tục')
  }
  await expect(finished(page)).toBeVisible()
  return ids
}

async function setVisibility(page: Page, state: 'hidden' | 'visible') {
  await page.evaluate((value) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => value })
    document.dispatchEvent(new Event('visibilitychange'))
  }, state)
}

test('đúng cả 10 câu: có kết quả, tính ngày học, nhớ kỷ lục, không đụng tiến độ từ', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page)
  await open(page)
  await expect(page.getByText('mỗi câu có 10 giây')).toBeVisible()
  await start(page)

  for (let number = 1; number <= 10; number++) {
    await expectNumber(page, number)
    await expectPhase(page, 'answer')
    const prompt = await current(page)
    expect(await speech.spoken()).toContain(prompt.heard.en)
    // Chưa trả lời thì chưa được xem nghĩa.
    await expect(button(page, 'Nghĩa')).toHaveCount(0)
    await answer(page)
    await expect(question(page).getByText(prompt.reply.en, { exact: true })).toBeVisible()
    await expect(question(page).getByText(prompt.heard.vi, { exact: true })).toHaveCount(0)
    await button(page, 'Nghĩa').click()
    await expect(question(page).getByText(prompt.heard.vi, { exact: true })).toBeVisible()
    await expect(page.getByText(`Liên tiếp ${number}`)).toHaveCount(number >= 3 ? 1 : 0)
    await tap(page, 'Tiếp tục')
  }

  await expect(finished(page)).toBeVisible()
  await expect(page.getByText('Đúng 10/10 câu', { exact: true })).toBeVisible()
  await expect(page.getByText('Kỷ lục 10/10')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Câu cần xem lại' })).toHaveCount(0)
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  expect(await stored(page, 'progress')).toBeNull()

  await tap(page, 'Chơi tiếp')
  await expectNumber(page, 1)
  await expectPhase(page, 'answer')
  expect(await speech.spoken()).toContain((await current(page)).heard.en)

  await page.goto('/english')
  await expect(homeRow(page)).toContainText('Kỷ lục 10/10')
})

test('chọn sai thì có lý do; bấm đúp "Tiếp tục" chỉ qua một câu; kết quả nhắc câu sai', async ({ page }) => {
  test.slow()
  const speech = await fakeSpeech(page)
  await open(page)
  await start(page)
  for (let number = 1; number <= 3; number++) {
    await answer(page)
    await tap(page, 'Tiếp tục')
  }
  await expectNumber(page, 4)
  await expect(page.getByText('Liên tiếp 3')).toBeVisible()

  const missed = await answer(page, { wrong: true })
  await expect(options(page).getByText(missed.wrong[0].why, { exact: true })).toBeVisible()
  await expect(question(page).getByText(missed.reply.en, { exact: true })).toBeVisible()
  await expect(question(page).getByText(missed.heard.vi, { exact: true })).toBeVisible()
  await expect(page.getByText(/Liên tiếp/)).toHaveCount(0)
  expect(await stored(page, 'quick')).toMatchObject({ missed: [missed.id] })

  await page.waitForTimeout(PAUSE)
  await button(page, 'Tiếp tục').dblclick()
  await expectNumber(page, 5)
  await expectPhase(page, 'answer')

  await finishRound(page, 5)
  await expect(page.getByText('Đúng 9/10 câu', { exact: true })).toBeVisible()
  const list = page.getByRole('list', { name: 'Câu cần xem lại' })
  await expect(list.getByRole('listitem')).toHaveCount(1)
  await expect(list).toContainText(missed.heard.en)
  await expect(list).toContainText(missed.reply.en)
  await expect(list).toContainText(missed.reply.vi)
  await list.getByRole('button', { name: 'Nghe câu đáp' }).click()
  expect(await speech.spoken()).toContain(missed.reply.en)
})

test('hai cú chạm rời nhau lên "Tiếp tục" không chọn luôn đáp án của câu sau', async ({ page }) => {
  await fakeSpeech(page)
  await seedEnglish(page, { settings: NO_AUTO_SPEAK })
  await open(page)
  await start(page)
  await answer(page)
  await page.waitForTimeout(PAUSE)
  const box = (await button(page, 'Tiếp tục').boundingBox())!
  const point = { x: box.x + box.width / 2, y: box.y + box.height / 2 }

  // Hai cú đều detail = 1 như iPhone: chỉ có chặn theo thời gian mới đỡ được.
  await page.mouse.click(point.x, point.y)
  await page.mouse.click(point.x, point.y)

  await expectNumber(page, 2)
  await expectPhase(page, 'answer')
  // Dưới ngón tay đúng là một câu đáp, nên test này có ý nghĩa.
  const last = (await options(page).getByRole('button').last().boundingBox())!
  expect(point.y).toBeGreaterThan(last.y)
  expect(point.y).toBeLessThan(last.y + last.height)
})

test('bấm đúp "Tiếp tục" ở câu 10 vẫn ở màn kết quả; về trang chính rồi Back không mở lại', async ({ page }) => {
  test.slow()
  await fakeSpeech(page)
  await open(page)
  await start(page)
  for (let number = 1; number <= 9; number++) {
    await answer(page)
    await tap(page, 'Tiếp tục')
  }
  await expectNumber(page, 10)
  await answer(page)
  await page.waitForTimeout(PAUSE)
  const box = (await button(page, 'Tiếp tục').boundingBox())!
  // Bên trái nút: ở màn kết quả chỗ đó là "Về trang chính".
  const point = { x: box.x + 20, y: box.y + box.height / 2 }

  await page.mouse.dblclick(point.x, point.y)

  await expect(finished(page)).toBeVisible()
  await expect(page).toHaveURL(/\/english\/quick$/)
  const home = (await link(page, 'Về trang chính').boundingBox())!
  expect(point.x).toBeGreaterThan(home.x)
  expect(point.x).toBeLessThan(home.x + home.width)
  expect(point.y).toBeGreaterThan(home.y)
  expect(point.y).toBeLessThan(home.y + home.height)

  await page.waitForTimeout(PAUSE)
  await link(page, 'Về trang chính').click()
  await expect(page).toHaveURL(/\/english$/)
  await page.goBack()
  await expect(page).not.toHaveURL(/english\/quick/)
})

test('hết giờ thì hiện câu đúng và lý do, rồi đứng chờ người học', async ({ page }) => {
  await page.clock.install()
  await fakeSpeech(page)
  await open(page)
  await start(page)
  await expectPhase(page, 'answer')
  const prompt = await current(page)

  await page.clock.runFor(11_000)

  await expectPhase(page, 'feedback')
  await expect(question(page).getByText('Hết giờ', { exact: true })).toBeVisible()
  await expect(question(page).getByText(prompt.reply.en, { exact: true })).toBeVisible()
  for (const wrong of prompt.wrong) await expect(options(page).getByText(wrong.why, { exact: true })).toBeVisible()
  await expect(page.getByRole('status').filter({ hasText: 'Hết giờ. Câu đúng:' })).toContainText(prompt.reply.en)
  expect(await stored(page, 'quick')).toMatchObject({ missed: [prompt.id] })

  await page.clock.runFor(10_000)
  await expectNumber(page, 1)
  await expectPhase(page, 'feedback')
})

test('chạm đúng đáp án ngay lúc vừa hết giờ thì không báo "Đúng"', async ({ page }) => {
  await page.clock.install()
  await fakeSpeech(page)
  await open(page)
  await start(page)
  await expectPhase(page, 'answer')
  const prompt = await current(page)
  // Bấm ngay khi câu hết giờ được ghi xuống máy: lúc đó đã chấm nhưng màn chưa kịp vẽ lại.
  await options(page)
    .getByRole('button', { name: prompt.reply.en, exact: true })
    .evaluate((target: HTMLElement) => {
      const write = Storage.prototype.setItem
      Storage.prototype.setItem = function (key, value) {
        write.call(this, key, value)
        if (!key.endsWith(':quick')) return
        Storage.prototype.setItem = write
        target.click()
      }
    })

  await page.clock.runFor(11_000)

  await expectPhase(page, 'feedback')
  await expect(page.getByRole('status').filter({ hasText: 'Hết giờ. Câu đúng:' })).toHaveCount(1)
  await expect(page.getByRole('status').filter({ hasText: /^Đúng$/ })).toHaveCount(0)
  expect(await stored(page, 'quick')).toMatchObject({ missed: [prompt.id] })
})

test('nghe lại thì đồng hồ đứng tới khi đọc xong', async ({ page }) => {
  await page.clock.install()
  // Máy đọc không bao giờ báo xong: lượt đọc chỉ kết thúc khi hết thời gian chờ, ít nhất hai giây.
  const speech = await fakeSpeech(page, { silent: true })
  await open(page)
  await start(page)
  await tap(page, 'Hiện chữ')
  await expectPhase(page, 'answer')
  const prompt = await current(page)
  await button(page, 'Nghe câu này').click()
  expect((await speech.spoken()).filter((text) => text === prompt.heard.en)).toHaveLength(2)

  await page.clock.runFor(10_500)
  await expectPhase(page, 'answer')

  await page.clock.runFor(11_000)
  await expectPhase(page, 'feedback')
})

test('ẩn app thì đồng hồ đứng, mở lại mới chạy tiếp', async ({ page }) => {
  await page.clock.install()
  await fakeSpeech(page)
  await open(page)
  await start(page)
  await expectPhase(page, 'answer')

  await setVisibility(page, 'hidden')
  await page.clock.runFor(20_000)
  await expectPhase(page, 'answer')

  await setVisibility(page, 'visible')
  await page.clock.runFor(11_000)
  await expectPhase(page, 'feedback')
})

test('máy đọc im: chưa có lựa chọn tới khi bấm "Hiện chữ", bấm là mở ngay', async ({ page }) => {
  test.slow()
  await fakeSpeech(page, { silent: true })
  await open(page)
  await start(page)

  for (let number = 1; number <= 10; number++) {
    await expectNumber(page, number)
    await expectPhase(page, 'listen')
    await expect(options(page)).toHaveCount(0)
    await expect(page.getByText(/\d+ giây$/)).toHaveCount(0)
    const prompt = await current(page)
    await expect(question(page).getByText(prompt.heard.en, { exact: true })).toHaveCount(0)
    await tap(page, 'Hiện chữ')
    // Ngắn hơn hẳn thời gian chờ máy đọc.
    await expect(question(page)).toHaveAttribute('data-phase', 'answer', { timeout: 1000 })
    await answer(page)
    await tap(page, 'Tiếp tục')
  }
  await expect(finished(page)).toBeVisible()
})

test('máy không có giọng đọc: vào thẳng câu đáp và chơi hết lượt', async ({ page }) => {
  test.slow()
  await fakeSpeech(page, { missing: true })
  await open(page)
  await start(page)
  await expectPhase(page, 'answer')
  await expect(button(page, 'Nghe câu này')).toHaveCount(0)
  await finishRound(page)
  await expect(button(page, 'Nghe câu đáp')).toHaveCount(0)
})

test('tắt tự đọc: có lựa chọn ngay, chỉ đọc khi bấm loa', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await seedEnglish(page, { settings: NO_AUTO_SPEAK })
  await open(page)
  await start(page)
  await expectPhase(page, 'answer')
  await expect(options(page).getByRole('button')).toHaveCount(3)
  expect(await speech.spoken()).toEqual([])

  await button(page, 'Nghe câu này').click()
  expect(await speech.spoken()).toEqual([(await current(page)).heard.en])
})

test('tắt tính giờ được nhớ sau khi tải lại, không đếm và không hết giờ', async ({ page }) => {
  await page.clock.install()
  await fakeSpeech(page)
  await open(page)
  const timer = page.getByRole('checkbox', { name: 'Tính giờ' })
  await expect(timer).toBeChecked()
  await timer.click()
  await page.reload()
  await expect(timer).not.toBeChecked()

  await start(page)
  await expectPhase(page, 'answer')
  await expect(page.getByText(/\d+ giây$/)).toHaveCount(0)
  await page.clock.runFor(20_000)
  await expectPhase(page, 'answer')
})

test('hết giờ cả 10 câu thì không tính ngày học', async ({ page }) => {
  test.slow()
  await page.clock.install()
  await fakeSpeech(page)
  await open(page)
  await start(page)
  for (let number = 1; number <= 10; number++) {
    await expectNumber(page, number)
    await expectPhase(page, 'answer')
    await page.clock.runFor(11_000)
    await expectPhase(page, 'feedback')
    await tap(page, 'Tiếp tục')
  }
  await expect(finished(page)).toBeVisible()
  await expect(page.getByText('Đúng 0/10 câu', { exact: true })).toBeVisible()
  await expect(page.getByText('Tự chọn ít nhất 5 câu thì mới tính ngày học.')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Câu cần xem lại' }).getByRole('listitem')).toHaveCount(10)
  expect(await stored(page, 'days')).toBeNull()
})

test('lượt mới gặp lại 4 câu sai cũ nhất; trả lời đúng thì câu ra khỏi danh sách', async ({ page }) => {
  test.slow()
  await fakeSpeech(page)
  const old = QUICK_PROMPTS.slice(0, 6).map((prompt) => prompt.id)
  await seedEnglish(page, { quick: { timer: true, best: 0, missed: ['gone/unknown', ...old] } })
  await open(page)
  await start(page)

  const ids = await finishRound(page)

  expect(new Set(ids).size).toBe(10)
  expect(ids.filter((id) => old.includes(id)).sort()).toEqual(old.slice(0, 4).sort())
  expect(await stored(page, 'quick')).toMatchObject({ missed: ['gone/unknown', ...old.slice(4)] })
})

test('thoát giữa chừng vẫn nhớ câu sai, không tính ngày học', async ({ page }) => {
  await fakeSpeech(page)
  await open(page)
  await start(page)
  const missed = await answer(page, { wrong: true })

  await link(page, 'Đóng').click()

  await expect(page).toHaveURL(/\/english$/)
  expect(await stored(page, 'quick')).toMatchObject({ missed: [missed.id] })
  expect(await stored(page, 'days')).toBeNull()
})

test('giảm chuyển động: vẫn chơi hết lượt và thấy kết quả', async ({ page }) => {
  test.slow()
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await fakeSpeech(page)
  await open(page)
  await start(page)
  await finishRound(page)
  await expect(page.getByText('Đúng 10/10 câu', { exact: true })).toBeVisible()
  await expect(button(page, 'Chơi tiếp')).toBeVisible()
})

test('màn nhỏ: hết giờ thì "Tiếp tục" vẫn nằm trong màn hình', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 640 })
  await page.clock.install()
  await fakeSpeech(page)
  await open(page)
  await start(page)
  await expectPhase(page, 'answer')
  await page.clock.runFor(11_000)
  await expectPhase(page, 'feedback')
  await expect(button(page, 'Tiếp tục')).toBeInViewport({ ratio: 0.99 })
})
