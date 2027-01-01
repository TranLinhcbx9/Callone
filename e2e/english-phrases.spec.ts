import { expect, test, type Locator, type Page } from '@playwright/test'
import { wordsOf } from '@/modules/english/domain/tiles'
import { PHRASE_BY_ID } from '@/modules/english/features/phrases/content/library'
import { CORE_PHRASES } from '@/modules/english/features/phrases/content/core'
import { addDaysIso, todayIsoDate } from '@/shared/lib/date'
import { fakeSpeech, seedEnglish, watchProblems } from './support/english'

// Mẫu câu qua giao diện thật, dưới đúng CSP sẽ deploy. Không cần mạng hay Supabase.
// Câu hỏi trong một lượt được xáo, nên thao tác luôn tra câu theo data-phrase đang hiện.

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

const today = todayIsoDate()
const [A, B, C] = CORE_PHRASES as [(typeof CORE_PHRASES)[number], (typeof CORE_PHRASES)[number], (typeof CORE_PHRASES)[number]]

const learning = (box: number, dueIn: number, sinceAgo = 30) => ({
  status: 'learning',
  box,
  due: addDaysIso(today, dueIn),
  since: addDaysIso(today, -sinceAgo),
})

/** Năm câu lấy hôm nay: hết hạn mức câu mới, nên lượt ôn chỉ còn đúng những câu đang thử. Phải là id thật. */
const quotaSpent = () => Object.fromEntries(CORE_PHRASES.slice(-5).map((phrase) => [phrase.id, learning(1, 1, 0)]))

const shortRound = (entries: Record<string, unknown>) => ({ phrases: { ...quotaSpent(), ...entries } })

const card = (page: Page) => page.getByTestId('phrase-card')
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const summary = (page: Page) => page.getByRole('heading', { name: 'Xong lượt ôn' })
const doneToday = (page: Page) => page.getByRole('heading', { name: 'Xong mẫu câu hôm nay' })
const homeRow = (page: Page) => page.getByRole('link').filter({ has: page.getByText('Mẫu câu', { exact: true }) })
const coreRow = (page: Page) => page.getByRole('button', { name: /Câu cứu cánh/ })
const speakers = (page: Page) => page.getByRole('button', { name: /^Nghe/ })

const stored = <T>(page: Page, key: string) =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(`callone:english:${name}`) ?? 'null') as unknown, key) as Promise<T>

type Entry = { box: number; due: string; since: string; status: string }
const entry = async (page: Page, id: string) => (await stored<Record<string, Entry>>(page, 'phrases'))[id]!
const days = (page: Page) => stored<string[] | null>(page, 'days')

async function tap(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  await page.waitForTimeout(PAUSE)
  await target.click()
}

/** Thẻ đang hiện phải đúng câu và đúng kiểu hỏi. */
async function expectCard(page: Page, id: string, kind: 'intro' | 'tiles' | 'flip') {
  await expect(card(page)).toHaveAttribute('data-phrase', id)
  await expect(card(page)).toHaveAttribute('data-kind', kind)
}

async function currentPhrase(page: Page) {
  const id = (await card(page).getAttribute('data-phrase'))!
  return PHRASE_BY_ID.get(id)!
}

/** Chạm lần lượt các mảnh. Mảnh đã dùng không còn là nút, nên chữ lặp lại lấy mảnh còn trong khay. */
async function place(page: Page, words: readonly string[]) {
  const tray = page.getByRole('group', { name: 'Các từ để ghép' })
  for (const word of words) await tray.getByRole('button', { name: word, exact: true }).first().click()
}

/** Ghép đúng câu đang hỏi rồi chấm. Chưa bấm "Tiếp tục". */
async function solve(page: Page) {
  await place(page, wordsOf((await currentPhrase(page)).en))
  await tap(page, button(page, 'Kiểm tra'))
  await expect(button(page, 'Tiếp tục')).toBeVisible()
}

/** Lật rồi tự chấm thẻ đang hiện. */
async function selfGrade(page: Page, name: 'Nói được' | 'Chưa nói được') {
  await tap(page, button(page, 'Lật thẻ'))
  await tap(page, button(page, name))
}

/** Điểm ở 75% bề ngang "Lật thẻ": sau khi lật thì chỗ đó là "Nói được". Giữa nút lại rơi vào khe giữa hai nút. */
async function rightOfFlip(page: Page) {
  await expect(button(page, 'Lật thẻ')).toBeVisible()
  await page.waitForTimeout(PAUSE)
  const box = (await button(page, 'Lật thẻ').boundingBox())!
  return { x: box.x + box.width * 0.75, y: box.y + box.height / 2 }
}

test('từ trang chính: 5 câu mới, ghép đúng cả 5, tải lại vẫn còn', async ({ page }) => {
  await fakeSpeech(page)
  await page.goto('/english')
  await expect(homeRow(page)).toContainText('5 câu mới mỗi ngày')
  await homeRow(page).click()
  await expect(page.getByRole('heading', { name: 'Mẫu câu', level: 1 })).toBeVisible()
  await link(page, 'Ôn mẫu câu').click()

  const fresh = CORE_PHRASES.slice(0, 5)
  for (const phrase of fresh) {
    await expectCard(page, phrase.id, 'intro')
    await expect(card(page)).toContainText(phrase.en)
    await tap(page, button(page, 'Tiếp tục'))
  }
  const asked: string[] = []
  for (let i = 0; i < fresh.length; i++) {
    await expect(card(page)).toHaveAttribute('data-kind', 'tiles')
    asked.push((await currentPhrase(page)).id)
    await solve(page)
    await tap(page, button(page, 'Tiếp tục'))
  }
  expect(asked.sort()).toEqual(fresh.map((phrase) => phrase.id).sort())

  await expect(summary(page)).toBeVisible()
  await expect(page.getByText('5 câu, đúng ngay lần đầu 5', { exact: true })).toBeVisible()
  await expect(page.getByText('5 câu mới', { exact: true })).toBeVisible()
  expect(await days(page)).toEqual([today])
  expect(await stored(page, 'progress')).toBeNull()

  await page.reload()
  await expect(doneToday(page)).toBeVisible()
  await page.goto('/english/phrases')
  await expect(doneToday(page)).toBeVisible()
  await expect(coreRow(page)).toContainText('5/40')
  await expect(link(page, 'Học thêm 5 câu')).toBeVisible()
  await expect(link(page, 'Luyện lại')).toBeVisible()
})

test('ghép sai thứ tự: hiện câu đúng, hỏi lại cuối lượt, về mức 1', async ({ page }) => {
  await seedEnglish(page, shortRound({ [A.id]: learning(2, -2), [B.id]: learning(1, -1) }))
  await page.goto('/english/phrases/review')

  await expectCard(page, A.id, 'tiles')
  await expect(button(page, 'Kiểm tra')).toBeDisabled()
  await place(page, [...wordsOf(A.en)].reverse())
  await tap(page, button(page, 'Kiểm tra'))
  await expect(card(page).getByText('Câu đúng', { exact: true })).toBeVisible()
  await expect(card(page).getByText(A.en, { exact: true })).toBeVisible()
  expect((await entry(page, A.id)).box).toBe(1)
  await tap(page, button(page, 'Tiếp tục'))

  await expectCard(page, B.id, 'tiles')
  await solve(page)
  await tap(page, button(page, 'Tiếp tục'))

  await expectCard(page, A.id, 'tiles')
  await solve(page)
  await tap(page, button(page, 'Tiếp tục'))

  await expect(page.getByText('2 câu, đúng ngay lần đầu 1', { exact: true })).toBeVisible()
  await expect(page.getByRole('list', { name: 'Cần xem lại' })).toContainText(A.en)
  // Lần ghép lại đúng không kéo mức lên.
  expect((await entry(page, A.id)).box).toBe(1)
})

test('ghép theo thứ tự khác trong orders cũng đạt và vẫn hiện câu mẫu', async ({ page }) => {
  const phrase = CORE_PHRASES.find((item) => item.orders)!
  await seedEnglish(page, shortRound({ [phrase.id]: learning(1, 0) }))
  await page.goto('/english/phrases/review')
  await expectCard(page, phrase.id, 'tiles')
  await place(page, wordsOf(phrase.orders![0]!))
  await tap(page, button(page, 'Kiểm tra'))
  await expect(card(page).getByText('Bạn ghép cũng đúng. Câu mẫu là:', { exact: true })).toBeVisible()
  await expect(card(page).getByText(phrase.en, { exact: true })).toBeVisible()
  expect((await entry(page, phrase.id)).box).toBe(2)
})

test('"Chưa nhớ": hiện câu, hỏi lại cuối lượt, tính là chưa đạt', async ({ page }) => {
  await seedEnglish(page, shortRound({ [A.id]: learning(2, -1) }))
  await page.goto('/english/phrases/review')

  await tap(page, button(page, 'Chưa nhớ'))
  await expect(card(page).getByText(A.en, { exact: true })).toBeVisible()
  await expect(page.getByRole('group', { name: 'Các từ để ghép' })).toHaveCount(0)
  expect((await entry(page, A.id)).box).toBe(1)
  expect(await days(page)).toBeNull()
  await tap(page, button(page, 'Tiếp tục'))

  await expectCard(page, A.id, 'tiles')
  await solve(page)
  await tap(page, button(page, 'Tiếp tục'))
  await expect(page.getByText('1 câu, đúng ngay lần đầu 0', { exact: true })).toBeVisible()
  expect((await entry(page, A.id)).box).toBe(1)
})

test('bấm đúp "Tiếp tục", kể cả hai cú rời nhau, chỉ qua một thẻ', async ({ page }) => {
  await page.goto('/english/phrases/review')

  await expectCard(page, A.id, 'intro')
  await page.waitForTimeout(PAUSE)
  await button(page, 'Tiếp tục').dblclick()
  await expectCard(page, B.id, 'intro')

  await page.waitForTimeout(PAUSE)
  await button(page, 'Tiếp tục').click()
  await button(page, 'Tiếp tục').click()
  await expectCard(page, C.id, 'intro')
})

test('mức 3 là thẻ lật; bấm đúp "Lật thẻ" không tự chấm', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await seedEnglish(page, shortRound({ [A.id]: learning(3, -2), [B.id]: learning(3, -1) }))
  await page.goto('/english/phrases/review')

  await expectCard(page, A.id, 'flip')
  await expect(card(page)).toContainText(A.vi)
  // Mặt trước chưa lộ đáp án: không nút nghe, không tự đọc.
  await expect(speakers(page)).toHaveCount(0)
  const spot = await rightOfFlip(page)
  expect(await speech.spoken()).toEqual([])

  await page.mouse.dblclick(spot.x, spot.y)
  await expect(button(page, 'Nói được')).toBeVisible()
  await expectCard(page, A.id, 'flip')
  expect((await entry(page, A.id)).box).toBe(3)
  await expect.poll(() => speech.spoken()).toContain(A.en)

  await tap(page, button(page, 'Nói được'))
  expect((await entry(page, A.id)).box).toBe(4)

  // Kiểu iPhone: hai cú rời nhau, cú nào cũng báo detail = 1.
  await expectCard(page, B.id, 'flip')
  const again = await rightOfFlip(page)
  await page.mouse.click(again.x, again.y)
  await page.mouse.click(again.x, again.y)
  await expect(button(page, 'Nói được')).toBeVisible()
  await expectCard(page, B.id, 'flip')
  expect((await entry(page, B.id)).box).toBe(3)
})

test('"Chưa nói được" thì gặp lại bằng ghép câu', async ({ page }) => {
  await seedEnglish(page, shortRound({ [A.id]: learning(4, -1) }))
  await page.goto('/english/phrases/review')

  await selfGrade(page, 'Chưa nói được')
  await expectCard(page, A.id, 'tiles')
  expect((await entry(page, A.id)).box).toBe(1)
  await solve(page)
  await tap(page, button(page, 'Tiếp tục'))
  await expect(page.getByText('1 câu, đúng ngay lần đầu 0', { exact: true })).toBeVisible()
  expect((await entry(page, A.id)).box).toBe(1)
})

test('16 câu đến hạn: bấm đúp câu cuối vẫn ở tổng kết, rồi "Ôn tiếp" ôn câu còn lại', async ({ page }) => {
  test.slow()
  const due = Object.fromEntries(CORE_PHRASES.slice(0, 16).map((phrase) => [phrase.id, learning(3, -1)]))
  await seedEnglish(page, shortRound(due))
  await page.goto('/english/phrases')
  await expect(page.getByText('16 câu cần ôn')).toBeVisible()
  await expect(page.getByText('Mỗi lượt ôn tối đa 15 câu.')).toBeVisible()
  await link(page, 'Ôn mẫu câu').click()

  for (let i = 0; i < 14; i++) {
    await expect(page.locator('header').getByText(`${i}/15`, { exact: true })).toBeVisible()
    await selfGrade(page, 'Nói được')
  }
  await tap(page, button(page, 'Lật thẻ'))
  await expect(button(page, 'Nói được')).toBeVisible()
  await page.waitForTimeout(PAUSE)
  const box = (await button(page, 'Nói được').boundingBox())!
  const spot = { x: box.x + box.width / 2, y: box.y + box.height / 2 }
  await page.mouse.click(spot.x, spot.y)
  await page.mouse.click(spot.x, spot.y)

  await expect(summary(page)).toBeVisible()
  await expect(page.getByText('15 câu, đúng ngay lần đầu 15', { exact: true })).toBeVisible()
  await tap(page, button(page, 'Ôn tiếp 1 câu'))
  await expect(card(page)).toBeFocused()
  await expect(card(page)).toHaveAttribute('data-kind', 'flip')
  await selfGrade(page, 'Nói được')
  await expect(page.getByText('1 câu, đúng ngay lần đầu 1', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Ôn tiếp/ })).toHaveCount(0)
  // Nút vừa bấm đã biến mất: focus phải theo sang màn mới, không rơi về đầu trang.
  await expect(page.getByRole('group', { name: 'Kết quả lượt ôn' })).toBeFocused()
})

test('"Luyện lại" trả lời đúng không nâng mức', async ({ page }) => {
  const before = learning(2, 5)
  await seedEnglish(page, shortRound({ [A.id]: before }))
  await page.goto('/english/phrases/review?mode=practice')
  await expect(page.getByRole('heading', { name: 'Luyện lại', level: 1 })).toBeVisible()

  // Lượt luyện gồm cả 5 câu lấy hôm nay.
  for (let i = 0; i < 6; i++) {
    await expect(page.locator('header').getByText(`${i}/6`, { exact: true })).toBeVisible()
    await solve(page)
    await tap(page, button(page, 'Tiếp tục'))
  }
  await expect(summary(page)).toBeVisible()
  expect(await entry(page, A.id)).toEqual(before)
})

test('chấm đúng câu cuối rồi thoát luôn vẫn tính ngày học', async ({ page }) => {
  await seedEnglish(page, shortRound({ [A.id]: learning(1, 0) }))
  await expect(homeRow(page)).toContainText('1 câu cần ôn')
  await page.goto('/english/phrases/review')
  await solve(page)

  await page.goto('/english')
  expect(await days(page)).toEqual([today])
  expect((await entry(page, A.id)).box).toBe(2)
})

test('về danh sách rồi bấm Back không mở lại lượt vừa xong', async ({ page }) => {
  await seedEnglish(page, shortRound({ [A.id]: learning(1, 0) }))
  await homeRow(page).click()
  await link(page, 'Ôn mẫu câu').click()
  await solve(page)
  await tap(page, button(page, 'Tiếp tục'))
  await tap(page, link(page, 'Về danh sách'))
  await expect(page).toHaveURL(/\/english\/phrases$/)
  await expect(doneToday(page)).toBeVisible()

  await page.goBack()
  await expect(page).toHaveURL(/\/english$/)
})

for (const [label, options] of [
  ['máy không có giọng đọc', { missing: true }],
  ['máy đọc không bao giờ báo đọc xong', { silent: true }],
] as const) {
  test(`${label}: vẫn đi hết lượt`, async ({ page }) => {
    await fakeSpeech(page, options)
    await seedEnglish(page, shortRound({ [A.id]: learning(1, -2), [B.id]: learning(3, -1) }))
    await page.goto('/english/phrases/review')
    const nothingToHear = 'missing' in options

    await expectCard(page, A.id, 'tiles')
    await solve(page)
    await expect(speakers(page)).toHaveCount(nothingToHear ? 0 : 1)
    await tap(page, button(page, 'Tiếp tục'))

    await expectCard(page, B.id, 'flip')
    await tap(page, button(page, 'Lật thẻ'))
    await expect(card(page).getByText(B.en, { exact: true })).toBeVisible()
    await expect(speakers(page)).toHaveCount(nothingToHear ? 0 : 1)
    await tap(page, button(page, 'Nói được'))

    await expect(page.getByText('2 câu, đúng ngay lần đầu 2', { exact: true })).toBeVisible()
    expect(await days(page)).toEqual([today])
  })
}

test('giảm chuyển động: thẻ lật vẫn đổi mặt và đi hết lượt', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seedEnglish(page, shortRound({ [A.id]: learning(3, -1) }))
  await page.goto('/english/phrases/review')

  await tap(page, button(page, 'Lật thẻ'))
  await expect(card(page).getByText(A.en, { exact: true })).toBeVisible()
  // Mặt trước chỉ khuất bằng CSS nên hỏi trình đọc màn hình: nó phải bị giấu khỏi cây trợ năng.
  await expect(card(page).locator('.en-flip-front')).toHaveAttribute('aria-hidden', 'true')
  await tap(page, button(page, 'Nói được'))
  await expect(summary(page)).toBeVisible()
})

test('vào /review khi không còn gì: trang trống có đường về', async ({ page }) => {
  await seedEnglish(page, { phrases: quotaSpent() })
  await page.goto('/english/phrases/review')
  await expect(doneToday(page)).toBeVisible()
  await expect(card(page)).toHaveCount(0)
  await tap(page, link(page, 'Về danh sách'))
  await expect(page).toHaveURL(/\/english\/phrases$/)
})

test('chạm một nhóm thì xem được câu, nghĩa và nghe được', async ({ page }) => {
  const speech = await fakeSpeech(page)
  await page.goto('/english/phrases')
  await coreRow(page).click()

  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText(A.en, { exact: true })).toBeVisible()
  await expect(dialog.getByText(A.vi, { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: `Nghe câu: ${A.en}`, exact: true }).click()
  await expect.poll(() => speech.spoken()).toContain(A.en)
})

test('id lạ trong máy không làm hỏng lượt ôn và được giữ nguyên', async ({ page }) => {
  const ghost = learning(2, -5)
  await seedEnglish(page, shortRound({ 'ghost/gone': ghost, [A.id]: learning(1, 0) }))
  await page.goto('/english/phrases/review')
  await expectCard(page, A.id, 'tiles')
  await solve(page)
  await tap(page, button(page, 'Tiếp tục'))
  await expect(page.getByText('1 câu, đúng ngay lần đầu 1', { exact: true })).toBeVisible()
  expect(await entry(page, 'ghost/gone')).toEqual(ghost)
})
