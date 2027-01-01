import { expect, test, type Page } from '@playwright/test'
import { saveEntry } from '@/modules/journal/api/entries'
import { addDaysIso, formatIsoDate, todayIsoDate } from '@/shared/lib/date'
import { mockGoogle } from './support/fakeGoogle'

// Module Nhật ký qua giao diện thật, dưới đúng CSP sẽ deploy. Google (đăng nhập, Drive, Docs) là giả, chạy trong
// trình duyệt test: không cần mạng, không cần Supabase. Bản build e2e có sẵn VITE_GOOGLE_CLIENT_ID giả.

const problems: string[] = []

test.beforeEach(async ({ page, context }) => {
  // Nhật ký cần đăng nhập. Máy còn chủ thì không khóa dù không có phiên, khỏi phải giả lập Supabase Auth.
  // Đặt trên context để cửa sổ thứ hai mở trong test cũng có.
  await context.addInitScript(() => localStorage.setItem('callone:account:owner', JSON.stringify('e2e-user')))
  problems.length = 0
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => {
    if (/Content Security Policy|Refused to/i.test(message.text())) problems.push(message.text())
  })
})

test.afterEach(() => expect(problems).toEqual([]))

const box = (page: Page) => page.getByRole('textbox', { name: 'Viết nhật ký' })
const savedPage = (page: Page) => page.getByRole('region', { name: 'Đã lưu trên Drive' })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const pending = (page: Page) => page.getByRole('region', { name: 'Trên máy, chưa lên Drive' })

/** Kết nối bằng chính nút Lưu, rồi chờ tới khi bài nằm trên Drive. */
async function connectAndSave(page: Page, text: string) {
  await page.goto('/journal')
  await box(page).fill(text)
  await button(page, 'Kết nối và lưu').click()
  await expect(savedPage(page)).toContainText(text)
  await expect(box(page)).toHaveValue('')
}

type Fake = Awaited<ReturnType<typeof mockGoogle>>
const documents = (fake: Fake) => fake.google.files.filter((file) => file.mimeType === 'document')
const lines = (fake: Fake) => fake.google.documents.get(documents(fake)[0]!.id)!.map((paragraph) => paragraph.text)

test('bấm "Kết nối và lưu": đăng nhập xong là lưu luôn, đúng thư mục và định dạng', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Dậy sớm đi bộ')

  await expect(page.getByText('Đã lưu vào Drive')).toBeVisible()
  await expect(page).toHaveURL(/\/journal$/)
  const [year, month, day] = todayIsoDate().split('-')
  const file = documents(fake)[0]!
  expect(fake.google.path(file)).toBe(`Nhật ký/${year}/Tháng ${month}/${day}-${month}-${year}`)
  expect(fake.google.documents.get(file.id)!.map((paragraph) => paragraph.style)).toEqual([
    'HEADING_1',
    'HEADING_3',
    'NORMAL_TEXT',
  ])
  await expect(button(page, 'Tài khoản Google')).toBeVisible()
})

test('nháp còn sau khi tải lại, lưu lần hai nối vào cùng file', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Buổi sáng')

  await box(page).fill('Buổi trưa')
  await page.reload()
  await expect(box(page)).toHaveValue('Buổi trưa')
  await button(page, 'Lưu vào Drive').click()

  await expect(savedPage(page)).toContainText('Buổi trưa')
  await expect(savedPage(page)).toContainText('Buổi sáng')
  expect(documents(fake)).toHaveLength(1)
})

test('Google đã nhận mà mất mạng: thử lưu lại không ghi hai lần', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Đoạn một')

  fake.faults.dropAppendResponse = true
  await box(page).fill('Đoạn hai')
  await button(page, 'Lưu vào Drive').click()
  await expect(page.getByRole('alert')).toContainText('Chưa lưu được')
  await expect(pending(page)).toContainText('Đoạn hai')

  await button(page, 'Thử lưu lại').click()
  await expect(pending(page)).toBeHidden()
  expect(lines(fake).filter((line) => line === 'Đoạn hai')).toHaveLength(1)
})

test('bấm Lưu chỉ cất trên máy, sửa được, tới khi bấm "Lưu vào Drive" mới đẩy lên theo thứ tự', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Đã ở Drive')

  await box(page).fill('Đoạn chờ một')
  await button(page, 'Lưu').click()
  await box(page).fill('Đoạn chờ hai, gõ sia')
  await button(page, 'Lưu').click()
  await expect(box(page)).toHaveValue('')
  await page.reload()
  await expect(pending(page)).toContainText('Đoạn chờ một')
  expect(lines(fake)).not.toContain('Đoạn chờ một')

  await pending(page).getByRole('button', { name: /^Sửa đoạn/ }).last().click()
  await expect(box(page)).toHaveValue('Đoạn chờ hai, gõ sia')
  await box(page).fill('Đoạn chờ hai')
  await button(page, 'Lưu vào Drive').click()

  await expect(pending(page)).toBeHidden()
  await expect(savedPage(page)).toContainText('Đoạn chờ hai')
  expect(lines(fake).filter((line) => line.startsWith('Đoạn chờ'))).toEqual(['Đoạn chờ một', 'Đoạn chờ hai'])
  expect(documents(fake)).toHaveLength(1)
})

test('phiên hết hạn giữa chừng: chữ còn, kết nối lại thì lưu được', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Trước khi hết phiên')

  fake.expireSessions()
  await box(page).fill('Sau khi hết phiên')
  await button(page, 'Lưu vào Drive').click()
  await expect(pending(page)).toContainText('Sau khi hết phiên')

  await button(page, 'Kết nối và lưu').click()
  await expect(savedPage(page)).toContainText('Sau khi hết phiên')
  expect(documents(fake)).toHaveLength(1)
})

test('màn lịch: chuỗi ngày, ngày đã viết, bấm vào ngày để đọc lại', async ({ page }) => {
  const fake = await mockGoogle(page)
  const today = todayIsoDate()
  const past = [1, 2, 3].map((ago) => addDaysIso(today, -ago))
  for (const date of past) {
    await saveEntry(fake.google, { date, block: { time: '07:45', text: `bài ngày ${date}`, sent: false } }, () => {})
  }

  await page.goto('/journal')
  await button(page, 'Kết nối tài khoản Google').click()
  await expect(button(page, 'Tài khoản Google')).toBeVisible()
  await page.getByRole('link', { name: 'Các ngày đã viết' }).click()

  await expect(page.getByRole('heading', { name: 'Đã viết' })).toBeVisible()
  await expect(page.getByText('3 ngày liền')).toBeVisible()
  const yesterday = past[0]!
  if (yesterday.slice(0, 7) !== today.slice(0, 7)) await button(page, 'Tháng trước').click()
  await page.getByRole('link', { name: `${formatIsoDate(yesterday)}, đã viết` }).click()
  await expect(savedPage(page)).toContainText(`bài ngày ${yesterday}`)
})

// Trang để mở qua đêm: đổi đồng hồ của trình duyệt từ 23:50 sang 00:05 hôm sau.
const BEFORE_MIDNIGHT = new Date('2026-12-27T23:50:00+07:00')
const AFTER_MIDNIGHT = new Date('2026-12-28T00:05:00+07:00')
const comeBack = (page: Page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))

test('"Kết nối và lưu" sau nửa đêm trên trang mở từ hôm trước: vẫn lưu đúng ngày đang viết', async ({ page }) => {
  const fake = await mockGoogle(page)
  await page.clock.setFixedTime(BEFORE_MIDNIGHT)
  await page.goto('/journal')
  await box(page).fill('Viết gần nửa đêm')
  await page.clock.setFixedTime(AFTER_MIDNIGHT)
  await button(page, 'Kết nối và lưu').click()

  await expect(savedPage(page)).toContainText('Viết gần nửa đêm')
  await expect(page).toHaveURL(/\/journal\/2026-12-27$/)
  expect(documents(fake).map((file) => file.name)).toEqual(['27-12-2026'])
})

test('qua nửa đêm rồi quay lại app: còn chữ dở thì ở lại ngày cũ và báo', async ({ page }) => {
  await mockGoogle(page)
  await page.clock.setFixedTime(BEFORE_MIDNIGHT)
  await page.goto('/journal')
  await box(page).fill('Viết dở')
  await page.clock.setFixedTime(AFTER_MIDNIGHT)
  await comeBack(page)

  await expect(page.getByText('Đã sang ngày mới')).toBeVisible()
  await expect(box(page)).toHaveValue('Viết dở')
  await expect(page.getByText('27 tháng 12, 2026')).toBeVisible()
  await button(page, 'Viết hôm nay').click()
  await expect(page.getByText('28 tháng 12, 2026')).toBeVisible()
  await expect(box(page)).toHaveValue('')
  await expect(page.getByText('Đã sang ngày mới')).toBeHidden()
})

test('qua nửa đêm, ô trống: tự sang ngày mới', async ({ page }) => {
  await mockGoogle(page)
  await page.clock.setFixedTime(BEFORE_MIDNIGHT)
  await page.goto('/journal')
  await expect(page.getByText('27 tháng 12, 2026')).toBeVisible()
  await page.clock.setFixedTime(AFTER_MIDNIGHT)
  await comeBack(page)
  await expect(page.getByText('28 tháng 12, 2026')).toBeVisible()
  await expect(page.getByText('Đã sang ngày mới')).toBeHidden()
})

test('đang lưu thì sang màn khác rồi quay lại: ô vẫn khóa, chữ không bị ghi hai lần', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Đoạn một')
  const release = fake.holdAppends()
  await box(page).fill('Đoạn hai')
  await button(page, 'Lưu vào Drive').click()
  // Vòng xoay có nhãn riêng nên tên nút không chỉ là "Đang lưu…".
  await expect(page.getByRole('button', { name: /Đang lưu/ })).toBeVisible()

  await page.getByRole('link', { name: 'Các ngày đã viết' }).click()
  await expect(page.getByRole('heading', { name: 'Đã viết' })).toBeVisible()
  await page.goBack()
  await expect(box(page)).toBeDisabled()
  release()

  await expect(savedPage(page)).toContainText('Đoạn hai')
  await expect(box(page)).toHaveValue('')
  expect(lines(fake).filter((line) => line === 'Đoạn hai')).toHaveLength(1)
})

test('chữ gõ ở cửa sổ khác trong lúc đang lưu không bị xóa', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Đoạn một')
  const release = fake.holdAppends()
  await box(page).fill('Đoạn hai')
  await button(page, 'Lưu vào Drive').click()
  // Vòng xoay có nhãn riêng nên tên nút không chỉ là "Đang lưu…".
  await expect(page.getByRole('button', { name: /Đang lưu/ })).toBeVisible()

  const other = await page.context().newPage()
  await other.route(/googleapis\.com/, (route) => route.abort())
  await other.goto('/journal')
  await box(other).fill('Đoạn hai, thêm từ cửa sổ khác')
  release()

  await expect(savedPage(page)).toContainText('Đoạn hai')
  await expect(box(page)).toHaveValue('Đoạn hai, thêm từ cửa sổ khác')
})

test('mất mạng lúc chưa kết nối: ở lại app và báo, chữ còn nguyên', async ({ page, context }) => {
  await mockGoogle(page)
  await page.goto('/journal')
  await box(page).fill('Viết lúc mất mạng')
  await context.setOffline(true)
  await button(page, 'Kết nối và lưu').click()

  await expect(page.getByText('Không có mạng')).toBeVisible()
  await expect(page).toHaveURL(/\/journal$/)
  await expect(box(page)).toHaveValue('Viết lúc mất mạng')
})

test('đăng nhập bằng tài khoản khác: menu không hiện email cũ, có lời báo', async ({ page }) => {
  const fake = await mockGoogle(page)
  await connectAndSave(page, 'Của tài khoản một')

  fake.expireSessions()
  fake.account.email = 'khac@gmail.com'
  fake.faults.failAbout = true
  await box(page).fill('Của tài khoản hai')
  await button(page, 'Lưu vào Drive').click()
  await button(page, 'Kết nối và lưu').click()
  await expect(savedPage(page)).toContainText('Của tài khoản hai')
  await button(page, 'Tài khoản Google').click()
  await expect(page.getByRole('menu')).not.toContainText('ban@gmail.com')

  fake.faults.failAbout = false
  await page.reload()
  await expect(page.getByText('Bạn vừa kết nối tài khoản khác')).toContainText('khac@gmail.com')
})

test('lưu hỏng khi bài cũ chưa tải xong: không chờ mãi', async ({ page }) => {
  const fake = await mockGoogle(page)
  fake.faults.dropAppendResponse = true
  await page.goto('/journal')
  await box(page).fill('Đi làm')
  await button(page, 'Kết nối và lưu').click()

  await expect(page.getByRole('alert')).toContainText('Chưa lưu được')
  await expect(savedPage(page)).toContainText('Đi làm')
})

test('đường dẫn ngày sai hoặc ở tương lai hiện trang không tìm thấy', async ({ page }) => {
  for (const path of ['/journal/khong-phai-ngay', `/journal/${addDaysIso(todayIsoDate(), 1)}`]) {
    await page.goto(path)
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible()
  }
})
