import { expect, test, type Page } from '@playwright/test'
import { BANK, TOPICS } from '@/modules/english/domain/bank'
import { addDaysIso, todayIsoDate } from '@/shared/lib/date'

// Module Học tiếng Anh qua giao diện thật, dưới đúng CSP sẽ deploy. Không cần mạng hay Supabase.

const problems: string[] = []

test.beforeEach(async ({ page }) => {
  // Máy đã thuộc một tài khoản (không có phiên nên không đồng bộ): tiến độ mới được lưu xuống máy.
  await page.addInitScript(() => {
    // Script này chạy cả ở trang trống (bấm Back hết lịch sử), nơi không được đụng localStorage.
    if (location.protocol.startsWith('http')) localStorage.setItem('callone:account:owner', '"e2e"')
  })
  problems.length = 0
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) problems.push(message.text())
  })
})

test.afterEach(() => expect(problems).toEqual([]))

const byId = new Map(BANK.map((word) => [word.id, word]))
const card = (page: Page) => page.getByTestId('lesson-card')
const done = (page: Page) => page.getByRole('heading', { name: 'Xong bài' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })

// App bỏ qua cú chạm đến quá sát lần đổi thẻ (bấm đúp). Người thật không bấm nhanh hơn thế, test cũng nghỉ một nhịp.
const PAUSE = 400

async function move(page: Page, name: 'Tiếp tục' | 'Biết rồi') {
  await page.waitForTimeout(PAUSE)
  await button(page, name).click()
}

async function readCard(page: Page) {
  const current = card(page)
  return { id: (await current.getAttribute('data-word'))!, kind: (await current.getAttribute('data-kind'))! }
}

/** Làm một thẻ: thẻ giới thiệu thì đi tiếp, câu hỏi thì trả lời đúng hoặc sai theo kho từ. */
async function playCard(page: Page, { wrong = false } = {}) {
  const { id, kind } = await readCard(page)
  if (kind !== 'intro') {
    const word = byId.get(id)!
    if (kind === 'type') {
      await page.getByRole('textbox', { name: 'Gõ từ tiếng Anh' }).fill(wrong ? 'zzz' : word.en)
      await button(page, 'Kiểm tra').click()
    } else {
      const right = kind === 'word' ? word.en : word.vi
      const options = page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button')
      await expect(options).toHaveCount(4)
      const labels = await options.allInnerTexts()
      const index = labels.findIndex((label) => (label.trim() === right) !== wrong)
      await options.nth(index).click()
    }
  }
  await move(page, 'Tiếp tục')
}

async function finishLesson(page: Page) {
  for (let i = 0; i < 60; i++) {
    await expect(card(page).or(done(page))).toBeVisible()
    if (await done(page).isVisible()) return
    await playCard(page)
  }
  throw new Error('bài học không kết thúc')
}

async function startLesson(page: Page) {
  await link(page, 'Bắt đầu học').click()
  await expect(card(page)).toBeVisible()
}

/** Ghi sẵn dữ liệu trên máy rồi mở lại trang. */
async function seed(page: Page, data: Record<string, unknown>) {
  await page.goto('/english')
  await page.evaluate((entries) => {
    for (const [key, value] of Object.entries(entries)) localStorage.setItem(`callone:english:${key}`, JSON.stringify(value))
  }, data)
  await page.reload()
}

test('lần đầu: 5 từ mới, làm hết bài thì xong hôm nay, tải lại vẫn còn', async ({ page }) => {
  await page.goto('/english')
  await expect(page.getByRole('heading', { name: 'Học tiếng Anh' })).toBeVisible()
  await startLesson(page)
  await finishLesson(page)
  await expect(page.getByText('5 từ, đúng ngay lần đầu 5')).toBeVisible()
  await expect(page.getByText('1 ngày liền')).toBeVisible()

  await link(page, 'Về trang chính').click()
  await expect(page.getByRole('heading', { name: 'Xong phần hôm nay' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Xong phần hôm nay' })).toBeVisible()
  await expect(link(page, 'Bắt đầu học')).toHaveCount(0)
  await expect(link(page, 'Học thêm 5 từ mới')).toBeVisible()
  await expect(link(page, 'Ôn lại từ đã học')).toBeVisible()
})

test('trả lời sai thì gặp lại ở cuối bài và được nhắc xem lại', async ({ page }) => {
  await page.goto('/english')
  await startLesson(page)
  for (let i = 0; i < 5; i++) await playCard(page)

  const missed = (await readCard(page)).id
  await playCard(page, { wrong: true })
  for (let i = 0; i < 4; i++) await playCard(page)

  await expect(card(page)).toHaveAttribute('data-word', missed)
  await playCard(page)
  await expect(done(page)).toBeVisible()
  await expect(page.getByText('5 từ, đúng ngay lần đầu 4')).toBeVisible()
  await expect(page.getByRole('list', { name: 'Cần xem lại' })).toContainText(byId.get(missed)!.vi)
})

test('"Biết rồi" thay bằng từ khác; bấm đúp "Tiếp tục" chỉ qua một thẻ', async ({ page }) => {
  await page.goto('/english')
  await startLesson(page)
  const [first, second, , , , sixth] = BANK
  await expect(card(page)).toHaveAttribute('data-word', first!.id)

  await move(page, 'Biết rồi')
  await expect(card(page)).toHaveAttribute('data-word', sixth!.id)

  await page.waitForTimeout(PAUSE)
  await button(page, 'Tiếp tục').dblclick()
  await expect(card(page)).toHaveAttribute('data-word', second!.id)

  await page.goto('/english/words/basics')
  await expect(page.getByRole('listitem').filter({ hasText: first!.vi })).toContainText('Bỏ qua')
})

test('từ đến hạn ở mức cao thì phải tự gõ, gõ đúng thì lên mức', async ({ page }) => {
  const today = todayIsoDate()
  await seed(page, { progress: { rice: { status: 'learning', box: 4, due: today, since: addDaysIso(today, -20) } } })
  await startLesson(page)

  await expect(card(page)).toHaveAttribute('data-kind', 'type')
  await expect(page.getByText('cơm, gạo')).toBeVisible()
  await page.getByRole('textbox', { name: 'Gõ từ tiếng Anh' }).fill('  Rice ')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Đúng rồi')).toBeVisible()

  const box = await page.evaluate(() => JSON.parse(localStorage.getItem('callone:english:progress')!).rice.box)
  expect(box).toBe(5)
})

test('thêm từ của mình: chặn trùng, được học trước, xóa rồi hoàn tác', async ({ page }) => {
  await page.goto('/english')
  await page.getByRole('link', { name: /Kho từ vựng/ }).click()
  await button(page, 'Thêm từ').click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Tiếng Anh').fill('rice')
  await dialog.getByLabel('Nghĩa tiếng Việt').fill('gạo')
  await dialog.getByRole('button', { name: 'Lưu' }).click()
  await expect(dialog.getByText('Từ này đã có trong kho với nghĩa đó.')).toBeVisible()

  await dialog.getByLabel('Tiếng Anh').fill('deploy')
  await dialog.getByLabel('Nghĩa tiếng Việt').fill('đưa lên chạy thật')
  await dialog.getByRole('button', { name: 'Lưu' }).click()
  await expect(dialog).toBeHidden()

  await page.goto('/english/words/mine')
  await page.getByRole('button', { name: /deploy/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Xóa từ' }).click()
  await expect(page.getByRole('heading', { name: 'Chưa có từ nào' })).toBeVisible()
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(page.getByRole('button', { name: /deploy/ })).toBeVisible()

  await page.goto('/english')
  await startLesson(page)
  await expect(card(page)).toContainText('deploy')
})

test('tìm không dấu trong kho', async ({ page }) => {
  await page.goto('/english/words')
  await page.getByRole('searchbox', { name: 'Tìm từ hoặc nghĩa' }).fill('com')
  await expect(page.getByRole('button', { name: /rice/ })).toBeVisible()
})

test('chạm đúp kiểu iPhone (hai cú rời nhau) cũng chỉ tính một lần', async ({ page }) => {
  await page.goto('/english')
  await startLesson(page)
  await page.waitForTimeout(PAUSE)
  await button(page, 'Biết rồi').click()
  await button(page, 'Biết rồi').click()
  await expect(card(page)).toHaveAttribute('data-word', BANK[5]!.id)

  await page.waitForTimeout(PAUSE)
  await button(page, 'Tiếp tục').click()
  await button(page, 'Tiếp tục').click()
  await expect(card(page)).toHaveAttribute('data-word', BANK[1]!.id)
})

test('về trang chính rồi bấm Back không mở lại bài để phát thêm từ', async ({ page }) => {
  await page.goto('/english')
  await startLesson(page)
  await finishLesson(page)
  await link(page, 'Về trang chính').click()
  await link(page, 'Học thêm 5 từ mới').click()
  await finishLesson(page)
  await link(page, 'Về trang chính').click()
  await expect(page.getByRole('heading', { name: 'Xong phần hôm nay' })).toBeVisible()

  await page.goBack()
  await expect(page).not.toHaveURL(/english\/learn/)
})

test('trả lời xong câu cuối rồi thoát luôn vẫn tính ngày học', async ({ page }) => {
  const today = todayIsoDate()
  await seed(page, {
    progress: { rice: { status: 'learning', box: 1, due: today, since: addDaysIso(today, -3) } },
    settings: { newPerDay: 5, autoSpeak: false, disabledTopics: TOPICS.map((topic) => topic.id) },
  })
  await startLesson(page)
  await page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button', { name: byId.get('rice')!.vi }).click()

  await page.goto('/english')
  await expect(page.getByText('1 ngày liền')).toBeVisible()
})

test('bỏ qua một từ trong kho thì hoàn tác được', async ({ page }) => {
  await page.goto('/english/words/food')
  const rice = page.getByRole('listitem').filter({ hasText: byId.get('rice')!.vi })
  await rice.getByRole('button').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Biết rồi, bỏ qua' }).click()
  await expect(rice).toContainText('Bỏ qua')
  await page.getByRole('button', { name: 'Hoàn tác' }).click()
  await expect(rice).toContainText('Mới')
})

test('chưa đăng nhập: học được, được mời đăng nhập, không ghi gì xuống máy', async ({ page }) => {
  // Chạy sau đoạn đặt chủ máy ở beforeEach nên bỏ được nó.
  await page.addInitScript(() => localStorage.removeItem('callone:account:owner'))
  await page.goto('/english')
  await expect(button(page, 'Đăng nhập bằng Google')).toBeVisible()

  await link(page, 'Bắt đầu học').click()
  await move(page, 'Biết rồi')
  await expect(card(page)).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key.startsWith('callone:english:')))).toEqual([])
})
