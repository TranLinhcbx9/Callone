import { expect, test, type Locator, type Page } from '@playwright/test'
import { findSituation, SITUATIONS } from '@/modules/english/content/situations'
import type { Situation, Turn } from '@/modules/english/content/types'
import { todayIsoDate } from '@/shared/lib/date'
import { fakeSpeech, seedEnglish, watchProblems } from './support/english'

// Hội thoại qua giao diện thật, dưới đúng CSP sẽ deploy. Không cần mạng hay Supabase.
// Ba lựa chọn xáo ngẫu nhiên nên mọi thao tác chọn đều tìm theo chữ, không theo vị trí.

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

// App bỏ qua cú chạm đến quá sát lần đổi màn (bấm đúp). Người thật không bấm nhanh hơn thế, test cũng nghỉ một nhịp.
const PAUSE = 400

const first = SITUATIONS[0]!
const coffee = findSituation('coffee')!
const total = SITUATIONS.length

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const chat = (page: Page) => page.getByRole('log', { name: 'Hội thoại' })
const bubble = (page: Page, en: string) => chat(page).getByText(en, { exact: true })
const options = (page: Page) => page.getByRole('group', { name: 'Câu đáp' })
const option = (page: Page, en: string) => options(page).getByRole('button', { name: en, exact: true })
const summary = (page: Page) => page.getByRole('heading', { name: 'Xong hội thoại' })
const step = (page: Page, turn: number, situation: Situation) =>
  page.locator('header').getByText(`${turn + 1}/${situation.turns.length}`, { exact: true })
const row = (page: Page, title: string) => page.getByRole('link').filter({ has: page.getByText(title, { exact: true }) })
const speakers = (page: Page) => page.getByRole('button', { name: /^Nghe/ })

const stored = (page: Page, key: string) =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(`callone:english:${name}`) ?? 'null') as unknown, key)

async function tap(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  await page.waitForTimeout(PAUSE)
  await target.click()
}

async function open(page: Page, situation: Situation) {
  await page.goto(`/english/talk/${situation.id}`)
  await tap(page, button(page, 'Bắt đầu'))
}

const answer = (page: Page, turn: Turn) => tap(page, option(page, turn.reply.en))
const next = (page: Page) => tap(page, button(page, 'Tiếp tục'))

/** Đáp đúng từ lượt `from` tới hết rồi sang màn tổng kết. */
async function playChat(page: Page, situation: Situation, from = 0) {
  for (let i = from; i < situation.turns.length; i++) {
    await expect(step(page, i, situation)).toBeVisible()
    await answer(page, situation.turns[i]!)
    await expect(bubble(page, situation.turns[i]!.reply.en).last()).toBeVisible()
    await next(page)
  }
  await expect(summary(page)).toBeVisible()
}

async function playRoleTurn(page: Page, situation: Situation, index: number) {
  const turn = situation.turns[index]!
  await expect(step(page, index, situation)).toBeVisible()
  await expect(page.getByText(`"${turn.reply.vi}"`, { exact: true })).toBeVisible()
  await expect(options(page)).toHaveCount(0)
  await tap(page, button(page, 'Hiện câu'))
  await expect(bubble(page, turn.reply.en).last()).toBeVisible()
  await next(page)
}

async function playRole(page: Page, situation: Situation) {
  for (let i = 0; i < situation.turns.length; i++) await playRoleTurn(page, situation, i)
  await expect(summary(page)).toBeVisible()
  await expect(button(page, 'Đóng vai lại')).toBeVisible()
}

/** Đếm số lần ba chấm từng xuất hiện, kể cả chớp qua giữa hai lần kiểm. */
async function watchTyping(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const state = window as Window & { __typing?: number }
    state.__typing = 0
    new MutationObserver(() => {
      if (document.querySelector('.en-typing')) state.__typing = (state.__typing ?? 0) + 1
    }).observe(document, { subtree: true, childList: true })
  })
  return () => page.evaluate(() => (window as Window & { __typing?: number }).__typing ?? -1)
}

test('từ trang chính làm trọn bài đầu: có đọc, lưu kết quả và ngày học, không đụng tiến độ từ', async ({ page }) => {
  const speech = await fakeSpeech(page)
  const progress = { rice: { status: 'learning', box: 2, due: todayIsoDate(), since: todayIsoDate() } }
  await seedEnglish(page, { progress })

  await expect(page.getByText(`0/${total} bài`, { exact: true })).toBeVisible()
  await expect(page.getByText(`Tiếp theo: ${first.title}`, { exact: true })).toBeVisible()
  await link(page, 'Vào bài').click()
  await tap(page, button(page, 'Bắt đầu'))

  const turns = first.turns.length
  for (let i = 0; i < turns; i++) {
    const turn = first.turns[i]!
    await expect(step(page, i, first)).toBeVisible()
    if (turn.partner) {
      await expect(bubble(page, turn.partner.en)).toBeVisible()
      await expect.poll(() => speech.spoken()).toContain(turn.partner.en)
    }
    await answer(page, turn)
    await expect.poll(() => speech.spoken()).toContain(turn.reply.en)
    if (i === turns - 1 && first.closing) {
      await expect(bubble(page, first.closing.en)).toBeVisible()
      await expect.poll(() => speech.spoken()).toContain(first.closing.en)
    }
    await next(page)
  }

  await expect(summary(page)).toBeVisible()
  await expect(page.getByText(`Đáp đúng ngay ${turns}/${turns} lượt`, { exact: true })).toBeVisible()
  for (const phrase of first.phrases) await expect(page.getByText(phrase.en, { exact: true }).first()).toBeVisible()

  await page.goto('/english')
  await page.reload()
  await expect(page.getByText(`1/${total} bài`, { exact: true })).toBeVisible()
  await expect(page.getByText(`Tiếp theo: ${SITUATIONS[1]!.title}`, { exact: true })).toBeVisible()
  expect(await stored(page, 'talk')).toEqual({ [first.id]: { done: todayIsoDate(), best: turns, total: turns } })
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  expect(await stored(page, 'progress')).toEqual(progress)
})

test('chọn sai thì có lý do, bấm lại không đổi gì, tổng kết chỉ tính lần chọn đầu', async ({ page }) => {
  await fakeSpeech(page)
  await open(page, coffee)
  const turn = coffee.turns[0]!
  const [wrong] = turn.wrong

  await tap(page, option(page, wrong.en))
  await expect(page.getByText(wrong.why, { exact: true })).toBeVisible()
  await expect(option(page, wrong.en)).toHaveAttribute('aria-disabled', 'true')
  // aria-disabled: Playwright coi là nút khóa nên phải ép bấm, như người thật vẫn chạm được.
  await option(page, wrong.en).click({ force: true })
  await expect(option(page, turn.reply.en)).not.toHaveAttribute('aria-disabled', 'true')
  await expect(button(page, 'Tiếp tục')).toHaveCount(0)

  await answer(page, turn)
  await expect(button(page, 'Tiếp tục')).toBeFocused()
  await expect(options(page)).toHaveCount(0)
  await next(page)
  await playChat(page, coffee, 1)

  const turns = coffee.turns.length
  await expect(page.getByText(`Đáp đúng ngay ${turns - 1}/${turns} lượt`, { exact: true })).toBeVisible()
  expect(await stored(page, 'talk')).toMatchObject({ coffee: { best: turns - 1, total: turns } })
})

test('bấm đúp "Tiếp tục", kể cả hai cú rời nhau kiểu iPhone, chỉ qua một lượt và không chọn hộ câu nào', async ({ page }) => {
  await fakeSpeech(page)
  await open(page, coffee)

  const untouched = async (turn: number) => {
    await expect(step(page, turn, coffee)).toBeVisible()
    await expect(options(page).getByRole('button')).toHaveCount(3)
    await expect(options(page).locator('[aria-disabled="true"]')).toHaveCount(0)
    await expect(button(page, 'Tiếp tục')).toHaveCount(0)
  }

  await answer(page, coffee.turns[0]!)
  await expect(button(page, 'Tiếp tục')).toBeVisible()
  await page.waitForTimeout(PAUSE)
  await button(page, 'Tiếp tục').dblclick()
  await untouched(1)

  await answer(page, coffee.turns[1]!)
  await expect(button(page, 'Tiếp tục')).toBeVisible()
  await page.waitForTimeout(PAUSE)
  const box = (await button(page, 'Tiếp tục').boundingBox())!
  const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
  await page.mouse.click(x, y)
  await page.mouse.click(x, y)
  await untouched(2)
})

test('đáp đúng lượt cuối rồi đóng luôn vẫn tính; bài kế được gợi ý', async ({ page }) => {
  await fakeSpeech(page)
  await open(page, first)
  const turns = first.turns.length
  for (let i = 0; i < turns; i++) {
    await answer(page, first.turns[i]!)
    if (i < turns - 1) await next(page)
  }
  await expect(button(page, 'Tiếp tục')).toBeVisible()
  await link(page, 'Đóng').click()

  await expect(page).toHaveURL(/\/english\/talk$/)
  await expect(row(page, first.title)).toContainText(`Đã xong, đúng ngay ${turns}/${turns}`)
  await expect(page.getByText('Nên học tiếp')).toHaveCount(1)
  await expect(row(page, SITUATIONS[1]!.title)).toContainText('Nên học tiếp')
  await page.reload()
  await expect(row(page, first.title)).toContainText('Đã xong')
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
})

test('về danh sách rồi bấm Back không mở lại bài vừa xong', async ({ page }) => {
  await fakeSpeech(page)
  await page.goto('/english')
  await link(page, 'Tất cả bài').click()
  await row(page, coffee.title).click()
  await tap(page, button(page, 'Bắt đầu'))
  await playChat(page, coffee)
  await tap(page, link(page, 'Về danh sách'))
  await expect(page).toHaveURL(/\/english\/talk$/)

  await page.goBack()
  await expect(page).toHaveURL(/\/english$/)
})

test('id lạ: trang trống có đường về', async ({ page }) => {
  await page.goto('/english/talk/khong-co-bai-nay')
  await expect(page.getByText('Không tìm thấy bài này')).toBeVisible()
  await link(page, 'Về danh sách').click()
  await expect(page).toHaveURL(/\/english\/talk$/)
  await expect(row(page, first.title)).toBeVisible()
})

test('lượt đầu không có người mở lời: người học nói trước', async ({ page }) => {
  await fakeSpeech(page)
  const situation = SITUATIONS.find((item) => !item.turns[0]!.partner)!
  await open(page, situation)
  await expect(chat(page).getByText('Bạn mở lời trước')).toBeVisible()
  await playChat(page, situation)
})

test('đóng vai: bỏ qua giữa chừng về tổng kết, làm hết thì được đóng lại, không đổi điểm', async ({ page }) => {
  await fakeSpeech(page)
  await open(page, coffee)
  await playChat(page, coffee)
  const saved = await stored(page, 'talk')

  await tap(page, button(page, 'Đóng vai'))
  await expect(page.getByText('Phần này không ghi âm, bạn tự so với câu mẫu.')).toBeVisible()
  await playRoleTurn(page, coffee, 0)
  await tap(page, button(page, 'Bỏ qua đóng vai'))
  await expect(summary(page)).toBeVisible()

  await tap(page, button(page, 'Đóng vai'))
  await playRole(page, coffee)
  expect(await stored(page, 'talk')).toEqual(saved)

  await tap(page, button(page, 'Đóng vai lại'))
  await expect(step(page, 0, coffee)).toBeVisible()
  await tap(page, button(page, 'Bỏ qua đóng vai'))
  await expect(summary(page)).toBeVisible()
})

test('máy không có giọng đọc: đi hết bài và đóng vai, không có nút loa', async ({ page }) => {
  await fakeSpeech(page, { missing: true })
  await open(page, coffee)
  await expect(bubble(page, coffee.turns[0]!.partner!.en)).toBeVisible()
  await expect(speakers(page)).toHaveCount(0)
  await playChat(page, coffee)
  await expect(speakers(page)).toHaveCount(0)
  await tap(page, button(page, 'Đóng vai'))
  await playRole(page, coffee)
})

test('máy đọc không bao giờ báo xong: vẫn đi hết bài và đóng vai', async ({ page }) => {
  await fakeSpeech(page, { silent: true })
  await open(page, coffee)
  await playChat(page, coffee)
  await tap(page, button(page, 'Đóng vai'))
  await playRole(page, coffee)
})

test('giảm chuyển động: không bao giờ hiện ba chấm', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await fakeSpeech(page)
  const typingSeen = await watchTyping(page)
  await open(page, coffee)
  await playChat(page, coffee)
  await tap(page, button(page, 'Đóng vai'))
  await playRole(page, coffee)
  expect(await typingSeen()).toBe(0)
})

test('ba chấm: chạm khung chat hoặc trả lời thì bỏ qua, đóng vai thì không có', async ({ page }) => {
  await fakeSpeech(page)
  await page.clock.install()
  await page.goto('/english/talk/coffee')
  await expect(button(page, 'Bắt đầu')).toBeVisible()
  // Đứng đồng hồ: mọi mốc 350ms và 400ms từ đây do test đẩy bằng runFor.
  await page.clock.pauseAt(new Date(Date.now() + 60_000))
  const dots = page.locator('.en-typing')
  const press = async (target: Locator, ms = PAUSE) => {
    await expect(target).toBeVisible()
    await page.clock.runFor(ms)
    await target.click()
  }
  const line = (index: number) => bubble(page, coffee.turns[index]!.partner!.en)

  await press(button(page, 'Bắt đầu'))
  await expect(dots).toHaveCount(1)
  await expect(line(0)).toHaveCount(0)
  await expect(options(page).getByRole('button')).toHaveCount(3)
  await chat(page).click()
  await expect(dots).toHaveCount(0)
  await expect(line(0)).toBeVisible()

  await press(option(page, coffee.turns[0]!.reply.en))
  await press(button(page, 'Tiếp tục'))
  await expect(dots).toHaveCount(1)
  // 360ms: đã qua chống bấm đúp mà ba chấm (400ms) vẫn còn.
  await press(option(page, coffee.turns[1]!.reply.en), 360)
  await expect(dots).toHaveCount(0)
  await expect(line(1)).toBeVisible()

  await press(button(page, 'Tiếp tục'))
  await expect(dots).toHaveCount(1)
  await page.clock.runFor(PAUSE)
  await expect(dots).toHaveCount(0)
  await expect(line(2)).toBeVisible()

  for (let i = 2; i < coffee.turns.length; i++) {
    await press(option(page, coffee.turns[i]!.reply.en))
    await press(button(page, 'Tiếp tục'))
  }
  await press(button(page, 'Đóng vai'))
  await expect(line(0)).toBeVisible()
  await expect(dots).toHaveCount(0)
})

test('màn 390x844: cả ba lựa chọn nằm trọn trong màn hình ở lượt 6', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await fakeSpeech(page)
  await open(page, coffee)
  for (let i = 0; i < 5; i++) {
    await answer(page, coffee.turns[i]!)
    await next(page)
  }
  await expect(step(page, 5, coffee)).toBeVisible()
  const choices = options(page).getByRole('button')
  await expect(choices).toHaveCount(3)
  for (const choice of await choices.all()) await expect(choice).toBeInViewport({ ratio: 1 })

  // Mở nghĩa ở câu sát khu chân: cả câu vẫn nằm trong khung chat.
  // Chờ hết ba chấm, nếu không nút "Nghĩa" cuối cùng là của câu trước.
  await expect(bubble(page, coffee.turns[5]!.partner!.en)).toBeVisible()
  await chat(page).getByRole('button', { name: 'Nghĩa' }).last().click()
  await expect(bubble(page, coffee.turns[5]!.partner!.vi)).toBeInViewport({ ratio: 1 })
  await expect(chat(page).getByRole('button', { name: 'Nghĩa' }).last()).toBeInViewport({ ratio: 1 })
})

test('xong cả 12 bài: trang chính mời luyện lại, danh sách không gợi ý bài nào', async ({ page }) => {
  const talk = Object.fromEntries(
    // best lớn hơn total: bài đã rút bớt lượt sau khi người học làm xong.
    SITUATIONS.map((situation) => [situation.id, { done: todayIsoDate(), best: 9, total: 5 }]),
  )
  await seedEnglish(page, { talk })
  await expect(page.getByText(`Bạn đã xong ${total} bài`, { exact: true })).toBeVisible()
  await expect(link(page, 'Vào bài')).toHaveCount(0)
  await link(page, 'Luyện lại hội thoại').click()

  await expect(page).toHaveURL(/\/english\/talk$/)
  await expect(page.getByText('Đã xong, đúng ngay 5/5', { exact: true })).toHaveCount(total)
  await expect(page.getByText('Nên học tiếp')).toHaveCount(0)
})

test('tắt tự đọc: không tự đọc gì, nút loa vẫn đọc', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await seedEnglish(page, { settings: { newPerDay: 5, autoSpeak: false, disabledTopics: [] } })
  await open(page, coffee)
  await playChat(page, coffee)
  await tap(page, button(page, 'Đóng vai'))
  await playRoleTurn(page, coffee, 0)
  await expect(step(page, 1, coffee)).toBeVisible()
  expect(await speech.spoken()).toEqual([])

  await speakers(page).first().click()
  await expect.poll(() => speech.spoken()).toEqual([coffee.turns[0]!.partner!.en])
})

test('đóng vai đọc lại câu của người kia, kể cả lần đóng lại', async ({ page }) => {
  const speech = await fakeSpeech(page)
  const opening = coffee.turns[0]!.partner!.en
  const times = async () => (await speech.spoken()).filter((text) => text === opening).length

  await open(page, coffee)
  await expect.poll(times).toBe(1)
  await playChat(page, coffee)
  await tap(page, button(page, 'Đóng vai'))
  await expect.poll(times).toBe(2)
  await playRole(page, coffee)
  await tap(page, button(page, 'Đóng vai lại'))
  await expect.poll(times).toBe(3)
})
