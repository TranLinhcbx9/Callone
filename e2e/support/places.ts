/**
 * Thao tác giao diện dùng chung cho test của module Quán ăn: Google giả, máy thứ hai, mở danh sách bằng link sửa, chọn
 * thành phố, thêm, lưu và xóa quán, hộp chia sẻ, theo dõi việc tạo danh sách. Gọi thẳng RPC thì dùng ./seed; làm mất
 * phản hồi và thay nút chia sẻ của hệ điều hành thì dùng ./group.
 */
import { expect, type Browser, type BrowserContext, type Locator, type Page, type TestInfo } from '@playwright/test'

/** Đường dẫn trang danh sách của chủ: chỉ có id, không có khóa. */
export const OWNER_URL = /\/places\/m\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/

/** Những host mà app có thể mở: khung thẻ, hai nút Google Maps và link quán người dùng dán vào. */
const GOOGLE = /^https:\/\/((www\.)?google\.com(\.vn)?|maps\.google\.com(\.vn)?|maps\.app\.goo\.gl|goo\.gl)\//

export interface GoogleRequest {
  url: string
  referer: string | undefined
}

/** Google giả: không gọi mạng thật, và ghi lại Referer của từng request. */
export async function stubGoogle(context: BrowserContext): Promise<GoogleRequest[]> {
  const seen: GoogleRequest[] = []
  await context.route(GOOGLE, async (route) => {
    const headers = await route.request().allHeaders()
    seen.push({ url: route.request().url(), referer: headers['referer'] })
    await route.fulfill({
      contentType: 'text/html; charset=utf-8',
      body: '<!doctype html><meta charset="utf-8"><title>Google giả</title><p>Thẻ giả</p>',
    })
  })
  return seen
}

/** Một "máy" thứ hai (localStorage trống), cùng cỡ màn hình với project đang chạy, cũng dùng Google giả. */
export async function newDevice(browser: Browser): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext()
  await stubGoogle(context)
  return { context, page: await context.newPage() }
}

/** Ảnh một bước, lưu ở test-results/places/<project>-<tên>.png (không commit). */
export async function shot(page: Page, info: TestInfo, name: string): Promise<void> {
  await page.screenshot({ path: `test-results/places/${info.project.name}-${name}.png` })
}

/** Các dòng quán trong danh sách (của chủ hay người xem): liên kết tới trang quán. */
export const placeRows = (page: Page): Locator => page.locator('a[href*="/p/"]')

export const placeRow = (page: Page, name: string): Locator => placeRows(page).filter({ hasText: name })

/** Token ở cuối một link /places/l/<token>, có hoặc không có phần /p/<id quán>. */
export function tokenOf(link: string): string {
  const match = /\/places\/l\/([A-Za-z0-9_-]{24})(?:\/p\/[0-9a-f-]+)?$/.exec(link)
  if (!match?.[1]) throw new Error(`Không phải link danh sách: ${link}`)
  return match[1]
}

/** Cần quyền clipboard-read đã cấp cho context. */
export const readClipboard = (page: Page): Promise<string> => page.evaluate(() => navigator.clipboard.readText())

/**
 * Toast nằm ở chân màn hình và ở điện thoại đè lên các nút phía dưới. Đưa chuột ra chỗ khác (đang trỏ vào thì toast
 * không tự tắt) rồi chờ nó đi, trước khi bấm vào chỗ nó có thể che.
 */
export async function toastsGone(page: Page): Promise<void> {
  await page.mouse.move(0, 0)
  await expect(page.locator('[data-sonner-toast]')).toHaveCount(0, { timeout: 12_000 })
}

export async function expectNoSideScroll(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
  expect(overflow, `trang ${new URL(page.url()).pathname.replace(/[^/]{24}/, '…')} không được cuộn ngang`).toBeLessThanOrEqual(0)
}

/** Vào bằng link sửa như chủ mở link đã cất: app lưu khóa rồi chuyển sang đường dẫn không chứa khóa. */
export async function openAsOwner(page: Page, editToken: string, listName: string): Promise<void> {
  await page.goto(`/places/l/${editToken}`)
  await expect(page).toHaveURL(OWNER_URL)
  await expect(page.getByRole('heading', { name: listName })).toBeVisible()
}

export async function openPlace(page: Page, name: string): Promise<void> {
  await placeRow(page, name).click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
}

/** Chọn thành phố: gõ (không dấu cũng được) rồi bấm gợi ý mang tên chuẩn. */
export async function pickCity(page: Page, typed: string, expected: string): Promise<void> {
  await page.locator('#place-city').click()
  // getByRole chứ không getByLabel: cmdk đặt aria-labelledby trỏ tới nhãn rỗng, tên của ô vẫn lấy từ aria-label.
  await page.getByRole('combobox', { name: 'Tìm thành phố' }).fill(typed)
  await page.getByRole('option', { name: expected, exact: true }).click()
  await expect(page.locator('#place-city')).toContainText(expected)
}

/** Từ trang danh sách của chủ: mở form "Thêm quán" và gõ tên. */
export async function startAdding(page: Page, name: string): Promise<void> {
  await page.getByRole('link', { name: 'Thêm quán' }).click()
  await expect(page.getByRole('heading', { name: 'Thêm quán' })).toBeVisible()
  await page.getByLabel('Tên quán').fill(name)
}

/** Bấm "Lưu quán" ở form thêm và chờ về trang danh sách. */
export async function savePlace(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Lưu quán' }).click()
  await expect(page).toHaveURL(OWNER_URL)
}

/** Đang sang form sửa: bấm nút thùng rác, xác nhận trong hộp hỏi và chờ về trang danh sách. */
export async function deleteFromForm(page: Page): Promise<void> {
  // Trang quán cũng có nút "Xóa quán": chờ form dựng xong đã, không thì bấm trúng nút của trang đang rời đi.
  await expect(page.getByRole('heading', { name: 'Sửa quán' })).toBeVisible()
  await page.getByRole('button', { name: 'Xóa quán' }).click()
  await page.getByRole('dialog', { name: 'Xóa quán này?' }).getByRole('button', { name: 'Xóa quán' }).click()
  await expect(page).toHaveURL(OWNER_URL)
}

/** Ghi lại token của mỗi lần trang gửi pl_create_list: server coi mỗi token mới là thêm một danh sách. */
export function watchCreateTokens(page: Page): Set<string> {
  const tokens = new Set<string>()
  page.on('request', (request) => {
    if (request.method() !== 'POST' || !request.url().endsWith('/rest/v1/rpc/pl_create_list')) return
    tokens.add((request.postDataJSON() as { p_token: string }).p_token)
  })
  return tokens
}

/** Token của các danh sách mà máy này đang nhớ. */
export const savedTokens = (page: Page): Promise<string[]> =>
  page.evaluate(() =>
    (JSON.parse(localStorage.getItem('callone:places:lists') ?? '[]') as { token: string }[]).map((list) => list.token),
  )

export async function openShare(page: Page): Promise<Locator> {
  await page.getByRole('button', { name: 'Chia sẻ danh sách' }).click()
  const dialog = page.getByRole('dialog', { name: 'Chia sẻ danh sách' })
  await expect(dialog.getByTestId('view-link')).toBeVisible()
  return dialog
}

/** Trong hộp chia sẻ đang mở: bấm đổi một loại link rồi xác nhận. */
export async function confirmRotate(page: Page, button: 'Đổi link xem' | 'Đổi link sửa'): Promise<void> {
  await page.getByRole('dialog', { name: 'Chia sẻ danh sách' }).getByRole('button', { name: button }).click()
  await page.getByRole('dialog', { name: `${button}?` }).getByRole('button', { name: 'Đổi link', exact: true }).click()
}
