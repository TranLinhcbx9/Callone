import { randomBytes, randomUUID } from 'node:crypto'
import { expect, test, type BrowserContext, type Request } from '@playwright/test'
import { loseResponsesOf, readSharedLink, stubNativeShare } from './support/group'
import {
  OWNER_URL,
  confirmRotate,
  deleteFromForm,
  expectNoSideScroll,
  newDevice,
  openAsOwner,
  openPlace,
  openShare,
  pickCity,
  placeRow,
  placeRows,
  readClipboard,
  savePlace,
  savedTokens,
  shot,
  startAdding,
  stubGoogle,
  toastsGone,
  tokenOf,
  watchCreateTokens,
} from './support/places'
import { readSupabaseConfig, rpc } from './support/seed'

/**
 * Luồng của module Quán ăn qua giao diện thật (thiết kế mục 3), chạy với Supabase local (cần .env.local, seed.sql đã
 * nâng giới hạn tạo danh sách): tạo danh sách và nhắc giữ link sửa, thêm quán (dán đoạn chia sẻ, nháp còn sau khi tải
 * lại, gợi ý quán gần giống, mất phản hồi không tạo trùng), lọc và tìm không dấu, tên có ký tự lạ ở màn 360px, thẻ
 * Google Maps, link xem chỉ đọc (kể cả gọi thẳng hàm ghi), "Gửi quán này", mở link sửa ở máy khác, máy không giữ link
 * sửa, hai máy cùng sửa, xóa quán (kể cả từ form sửa rồi bấm Back), thêm lại quán bị xóa ở máy khác, "Mình đang ở
 * đây", CSP, Referer và token không lọt ra ngoài, đổi hai loại link khi mất phản hồi, đổi tên và xóa danh sách, tạo
 * danh sách mà mất phản hồi (rồi bấm lại ngay, hay tải lại trang rồi mới bấm), cỡ các nút khi trang module trục trặc.
 *
 * Google luôn là giả (stubGoogle): test không gọi ra mạng. Các test trong khối "một danh sách dùng chung" dùng MỘT danh
 * sách do test đầu tạo qua giao diện (tạo danh sách bị giới hạn mỗi 10 phút), chạy nối tiếp và bước sau dựa vào kết quả
 * bước trước. Các test sau khối đó tự lo dữ liệu nên không bị bỏ qua khi khối trên hỏng. Mỗi test mở context mới nên là
 * một "máy" mới: chủ vào lại bằng link sửa. Ảnh chụp ở test-results/places/ (không commit).
 */

const LIST = 'Quán ruột'
const BUN_BO = 'Bún bò cô Ba'
const CHE = 'Chè hẻm dì Tư'
const COM_HEN = 'Cơm hến chú Năm'
const LONG_NAME = `Bún "Ngon" !&#? ${'x'.repeat(50)}`
const LONG_ADDRESS = `Hẻm 1!2&3#4?5 "Cầu Đá" ${'y'.repeat(100)}`
const SHORT_LINK = 'https://maps.app.goo.gl/AbCd1234'
const SHARE_TEXT = `${BUN_BO}\n1 Lê Lợi, Huế\n${SHORT_LINK}`
const OFFLINE = 'Không có kết nối mạng. Kiểm tra mạng rồi thử lại.'

/** Đúng tập khóa của một quán mà người xem được nhận (hợp đồng mục 4): không trạng thái, phiên bản, cờ ẩn, thời điểm. */
const VIEWER_PLACE_KEYS = [
  'address',
  'city',
  'dish',
  'id',
  'lat',
  'lng',
  'map_card_ok',
  'maps_url',
  'meal_times',
  'name',
  'note',
  'price_band',
  'rating',
  'tags',
  'visited_month',
]

/**
 * Đăng nhập một tài khoản mới: đăng ký bằng email trên Supabase local (Google không thử tự động được) rồi đặt phiên
 * vào máy đúng chỗ app đọc. Trả phiên để đăng nhập cùng tài khoản trên máy khác.
 */
async function signIn(context: BrowserContext, session?: Session): Promise<Session> {
  const { url, key } = readSupabaseConfig()
  if (!session) {
    const response = await fetch(`${url}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: key, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: `e2e-${randomUUID()}@example.com`, password: randomUUID() }),
    })
    expect(response.ok, 'đăng ký tài khoản test trên Supabase local').toBe(true)
    session = (await response.json()) as Session
  }
  await context.addInitScript(
    ([name, value, owner]) => {
      // Chỉ đặt lần đầu: phiên được làm mới thì không ghi đè bản cũ lên.
      if (localStorage.getItem(name) === null) {
        localStorage.setItem(name, value)
        localStorage.setItem('callone:account:owner', owner)
      }
    },
    [`sb-${new URL(url).hostname.split('.')[0]}-auth-token`, JSON.stringify(session), JSON.stringify(session.user.id)] as const,
  )
  return session
}

interface Session {
  access_token: string
  user: { id: string }
}

test.beforeEach(async ({ context }) => {
  await stubGoogle(context)
})

test.describe('một danh sách dùng chung', () => {
  test.describe.configure({ mode: 'serial' })

  let editToken = ''
  let viewToken = ''
  let listPath = ''

  test.afterAll(async () => {
    // Xóa mềm cho gọn database. Lỗi ở đây không đáng làm hỏng kết quả test.
    if (editToken) await rpc('pl_delete_list', { p_token: editToken }).catch(() => undefined)
  })

  interface OwnerSnapshot {
    list: { view_version: number; view_token: string }
    places: { id: string; name: string; dish: string | null; note: string | null; hidden: boolean }[]
  }

  const snapshot = () => rpc<OwnerSnapshot>('pl_get_list', { p_token: editToken })
  const savedPlace = async (name: string) => (await snapshot()).places.find((place) => place.name === name)

  test('tạo danh sách: nhắc giữ link sửa tới khi đã chép, địa chỉ không chứa khóa', async ({ page, context }, info) => {
    await signIn(context)
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await page.goto('/places')
    await expect(page.getByRole('heading', { name: 'Quán ăn' })).toBeVisible()
    await expect(page.getByText('Chưa có danh sách nào')).toBeVisible()
    await shot(page, info, '01-trang-module-trong')

    await page.getByRole('button', { name: 'Tạo danh sách' }).click()
    const dialog = page.getByRole('dialog', { name: 'Tạo danh sách' })
    await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
    await expect(dialog.getByText('Nhập tên danh sách.')).toBeVisible()
    await dialog.getByLabel('Tên danh sách').fill(LIST)
    await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()

    await expect(page).toHaveURL(OWNER_URL)
    listPath = new URL(page.url()).pathname
    await expect(page.getByRole('heading', { name: LIST })).toBeVisible()
    await expect(page.getByText('Chưa có quán nào')).toBeVisible()
    const reminder = page.getByRole('region', { name: 'Giữ link sửa này' })
    await expect(reminder).toBeVisible()
    await shot(page, info, '02-vua-tao')

    // Chưa chép thì tải lại vẫn còn nhắc: đường dẫn trang không chứa khóa, link đã cất là đường vào duy nhất.
    await page.reload()
    await expect(reminder).toBeVisible()

    await reminder.getByRole('button', { name: 'Sao chép link sửa' }).click()
    await expect(reminder).toHaveCount(0)
    const editLink = await readClipboard(page)
    editToken = tokenOf(editLink)
    expect(editLink).toBe(new URL(`/places/l/${editToken}`, page.url()).toString())
    expect(page.url()).not.toContain(editToken)

    await page.reload()
    await expect(page.getByRole('heading', { name: LIST })).toBeVisible()
    await expect(reminder).toHaveCount(0)
  })

  test('thêm quán: dán đoạn chia sẻ chỉ lấy link, link lạ bị báo, nháp còn sau khi tải lại', async ({ page }, info) => {
    await openAsOwner(page, editToken, LIST)
    await page.getByRole('link', { name: 'Thêm quán' }).click()
    const maps = page.getByLabel('Link Google Maps')
    const rejected = page.getByText('Chỉ nhận link mở địa điểm trên Google Maps, không nhận link chỉ đường.')

    // Link không phải của Google Maps: nói ngay dưới ô, và khi lưu thì báo lỗi chứ không lặng lẽ bỏ mất.
    await maps.fill('https://example.com/bun-bo')
    await expect(page.getByText('Chưa thấy link mở địa điểm Google Maps trong đoạn này.')).toBeVisible()
    await page.getByRole('button', { name: 'Lưu quán' }).click()
    await expect(page.getByText('Nhập tên quán.')).toBeVisible()
    await expect(page.getByText('Chọn hoặc nhập thành phố.')).toBeVisible()
    await expect(rejected).toBeVisible()
    await expect(page).toHaveURL(/\/new$/)
    // Link chỉ đường cũng bị từ chối: nó lộ điểm xuất phát của người chép.
    await maps.fill('https://www.google.com/maps/dir/Nha/Quan')
    await expect(rejected).toBeVisible()

    await page.getByLabel('Tên quán').fill(BUN_BO)
    await pickCity(page, 'hue', 'Huế')
    await page.getByRole('radio', { name: '5 sao' }).click()
    await page.getByLabel('Món nên gọi').fill('bò gân')
    await page.getByRole('button', { name: '30–60k' }).click()
    await page.getByRole('button', { name: 'Sáng', exact: true }).click()
    await page.locator('#place-tags').fill('bún phở')
    await page.locator('#place-tags').press('Enter')
    await page.getByLabel('Địa chỉ').fill('1 Lê Lợi')
    await page.getByLabel('Tháng ăn gần nhất').fill('2026-03')
    await page.getByLabel('Ghi chú').fill('Đi sớm, trưa là hết')

    // Đoạn chia sẻ của Google Maps trên Android: tên, địa chỉ rồi link rút gọn.
    await maps.fill(SHARE_TEXT)
    await expect(rejected).toHaveCount(0)
    await expect(page.getByText(`Sẽ lưu link ${SHORT_LINK}`)).toBeVisible()
    await shot(page, info, '03-form')

    await page.reload()
    await expect(page.getByText('Đã khôi phục phần bạn đang gõ dở.')).toBeVisible()
    await expect(page.getByLabel('Tên quán')).toHaveValue(BUN_BO)
    await expect(page.getByLabel('Link Google Maps')).toHaveValue(SHARE_TEXT)

    await savePlace(page)
    await expect(page.getByText('Đã lưu quán').first()).toBeVisible()
    const row = placeRow(page, BUN_BO)
    await expect(row).toContainText('Huế · ăn 03/2026')
    await expect(row).toContainText('30–60k')
    await expect(row).toContainText('bò gân')
    await expect(row.getByRole('img', { name: 'Điểm của bạn: 5 trên 5 sao' })).toBeVisible()
    await expect(page.getByText('Sao là điểm bạn tự chấm, không phải sao Google.')).toBeVisible()
    await shot(page, info, '04-danh-sach')
  })

  test('mất phản hồi khi lưu: bấm lại không tạo quán trùng', async ({ page }, info) => {
    await openAsOwner(page, editToken, LIST)
    // Đang gõ mà giống quán đã có (không cần dấu) thì gợi ý mở quán đó.
    await startAdding(page, 'bun bo')
    await expect(page.getByText('Đã có quán tên gần giống:')).toBeVisible()
    await expect(page.getByRole('link', { name: BUN_BO })).toBeVisible()
    await page.getByLabel('Tên quán').fill(CHE)
    await expect(page.getByText('Đã có quán tên gần giống:')).toHaveCount(0)
    await pickCity(page, 'hue', 'Huế')
    await page.getByRole('radio', { name: 'Muốn thử' }).click()

    // Server ghi xong mà phản hồi mất, cả hai lần app tự gửi lại cũng vậy.
    const restore = await loseResponsesOf(page, 'pl_save_place', 3)
    await page.getByRole('button', { name: 'Lưu quán' }).click()
    await expect(page.getByText(OFFLINE)).toBeVisible({ timeout: 15_000 })
    await expect(page.getByLabel('Tên quán')).toHaveValue(CHE)
    await shot(page, info, '05-mat-phan-hoi')
    await restore()

    await savePlace(page)
    await page.getByRole('radio', { name: /^Muốn thử/ }).click()
    await expect(placeRow(page, CHE)).toHaveCount(1)
    await expect(placeRows(page)).toHaveCount(1)

    // Một quán đã ăn nhưng giấu khỏi link xem. Thành phố lần trước được điền sẵn.
    await startAdding(page, COM_HEN)
    await expect(page.locator('#place-city')).toContainText('Huế')
    await page.getByRole('button', { name: 'Trưa', exact: true }).click()
    await page.getByRole('checkbox', { name: 'Ẩn khỏi link xem' }).click()
    await savePlace(page)
    await page.getByRole('radio', { name: /^Đã ăn/ }).click()
    await expect(placeRow(page, COM_HEN)).toContainText('Đang ẩn')
    await expect(placeRow(page, BUN_BO)).not.toContainText('Đang ẩn')
    expect((await snapshot()).places).toHaveLength(3)
  })

  test('tìm không cần dấu, lọc theo thành phố, buổi và nhãn', async ({ page }) => {
    await openAsOwner(page, editToken, LIST)
    await expect(placeRows(page)).toHaveCount(2)

    const search = page.getByLabel('Tìm quán')
    await search.fill('bo gan')
    await expect(placeRows(page)).toHaveCount(1)
    await expect(placeRow(page, BUN_BO)).toBeVisible()
    await search.fill('khong co quan nay')
    await expect(page.getByText('Không có quán nào khớp')).toBeVisible()
    await page.getByRole('button', { name: 'Bỏ lọc' }).first().click()
    await expect(placeRows(page)).toHaveCount(2)

    await page.getByRole('button', { name: 'Lọc theo thành phố' }).click()
    await page.getByRole('menuitemradio', { name: 'Huế' }).click()
    await expect(placeRows(page)).toHaveCount(2)
    await page.getByRole('button', { name: 'Lọc theo buổi' }).click()
    await page.getByRole('menuitemradio', { name: 'Sáng' }).click()
    await expect(placeRows(page)).toHaveCount(1)
    await page.getByRole('button', { name: 'Lọc theo nhãn' }).click()
    await page.getByRole('menuitemradio', { name: 'bún phở' }).click()
    await expect(placeRow(page, BUN_BO)).toBeVisible()

    // Vào xem một quán rồi quay lại: bộ lọc còn nguyên.
    await openPlace(page, BUN_BO)
    await page.getByRole('link', { name: 'Quay lại' }).click()
    await expect(page.getByRole('button', { name: 'Lọc theo buổi: Sáng' })).toBeVisible()
  })

  test('tên và địa chỉ có ! & # ? và nháy: link Google mã hóa đúng, không tràn ở màn 360px', async ({ page }, info) => {
    await page.setViewportSize({ width: 360, height: 740 })
    await openAsOwner(page, editToken, LIST)
    await startAdding(page, LONG_NAME)
    await pickCity(page, 'sai gon', 'TP.HCM')
    await page.getByRole('radio', { name: '3 sao' }).click()
    await page.getByLabel('Địa chỉ').fill(LONG_ADDRESS)
    await expectNoSideScroll(page)
    await savePlace(page)
    await expectNoSideScroll(page)

    await openPlace(page, LONG_NAME)
    await expectNoSideScroll(page)
    const query = `${LONG_NAME}, ${LONG_ADDRESS}, TP.HCM`
    await expect(page.getByRole('link', { name: 'Xem trên Google Maps' })).toHaveAttribute(
      'href',
      `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`,
    )
    await expect(page.getByRole('link', { name: 'Chỉ đường' })).toHaveAttribute(
      'href',
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(query)}`,
    )
    await page.getByRole('button', { name: 'Xem thử thẻ' }).click()
    // "!" là dấu ngăn trong pb nên bị bỏ khỏi truy vấn.
    await expect(page.locator('iframe')).toHaveAttribute(
      'src',
      `https://www.google.com/maps/embed?origin=mfe&pb=!1m2!2m1!1s${encodeURIComponent(query.replaceAll('!', ''))}`,
    )
    await expectNoSideScroll(page)
    await shot(page, info, '06-ten-dai-360')
    await page.getByRole('button', { name: 'Sai quán' }).click()
  })

  test('thẻ Google Maps: xem thử rồi mới bật, "Ẩn thẻ" tắt được, đổi địa chỉ phải xác nhận lại', async ({ page }, info) => {
    await openAsOwner(page, editToken, LIST)
    await openPlace(page, BUN_BO)
    const frame = page.locator(`iframe[title="Thẻ Google Maps của ${BUN_BO}"]`)
    const preview = page.getByRole('button', { name: 'Xem thử thẻ' })
    const confirmed = page.getByText('Thẻ đang bật, ai xem được quán này cũng thấy.')
    // Chưa bấm xem thử thì không có gì tải từ Google.
    await expect(page.locator('iframe')).toHaveCount(0)

    await preview.click()
    await frame.scrollIntoViewIfNeeded()
    await expect(frame).toHaveAttribute('sandbox', 'allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox')
    await expect(frame).toHaveAttribute('loading', 'lazy')
    expect(await frame.getAttribute('referrerpolicy')).toBeNull()
    // Khung luôn rộng ít nhất 400px (để Google hiện sao) rồi thu nhỏ cho vừa cột.
    const sizes = await frame.evaluate((element) => ({
      layout: (element as HTMLIFrameElement).offsetWidth,
      visible: element.getBoundingClientRect().width,
      column: element.parentElement?.clientWidth ?? 0,
    }))
    expect(sizes.layout).toBeGreaterThanOrEqual(400)
    expect(Math.abs(sizes.visible - sizes.column)).toBeLessThanOrEqual(1)
    await shot(page, info, '07-xem-thu-the')

    await page.getByRole('button', { name: 'Sai quán' }).click()
    await expect(page.getByText('Đã bỏ thẻ này. Sửa tên hoặc địa chỉ cho rõ hơn rồi xem lại.')).toBeVisible()
    await expect(frame).toHaveCount(0)

    await preview.click()
    await page.getByRole('button', { name: 'Đúng quán' }).click()
    await expect(confirmed).toBeVisible()
    await page.reload()
    await expect(confirmed).toBeVisible()
    await expect(frame).toHaveCount(1)

    await page.getByRole('button', { name: 'Ẩn thẻ' }).click()
    await expect(page.getByText('Đã ẩn thẻ')).toBeVisible()
    await expect(preview).toBeVisible()
    await expect(frame).toHaveCount(0)
    await toastsGone(page)
    await preview.click()
    await page.getByRole('button', { name: 'Đúng quán' }).click()
    await expect(confirmed).toBeVisible()

    // Đổi địa chỉ: thẻ tắt, phải xem và xác nhận lại.
    await page.getByRole('link', { name: 'Sửa quán' }).click()
    await page.getByLabel('Địa chỉ').fill('3 Lê Lợi')
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(page.getByRole('heading', { name: BUN_BO, exact: true })).toBeVisible()
    await expect(preview).toBeVisible()
    await expect(confirmed).toHaveCount(0)
    await toastsGone(page)
    await preview.click()
    await page.getByRole('button', { name: 'Đúng quán' }).click()
    await expect(confirmed).toBeVisible()
  })

  test('link xem ở máy khác: chỉ quán đã ăn và không ẩn, không có nút sửa, không ghi được', async ({ page, browser, isMobile }, info) => {
    await openAsOwner(page, editToken, LIST)
    const share = await openShare(page)
    const viewLink = (await share.getByTestId('view-link').textContent()) ?? ''
    viewToken = tokenOf(viewLink)
    expect(viewToken).not.toBe(editToken)
    await expect(share.getByText('Ai có link này đều sửa và xóa được danh sách.')).toBeVisible()
    await shot(page, info, '08-chia-se')

    const viewer = await newDevice(browser)
    try {
      const other = viewer.page
      if (isMobile) await stubNativeShare(other)
      else await viewer.context.grantPermissions(['clipboard-read', 'clipboard-write'])
      await other.goto(viewLink)
      await expect(other.getByRole('heading', { name: LIST })).toBeVisible()
      await expect(other.getByText('Danh sách chỉ xem')).toBeVisible()
      // Quán đã ăn và không ẩn, điểm cao trước.
      await expect(placeRows(other)).toHaveCount(2)
      await expect(placeRows(other).first()).toContainText(BUN_BO)
      await expect(placeRows(other).nth(1)).toContainText(LONG_NAME)
      await expect(other.getByText(CHE)).toHaveCount(0)
      await expect(other.getByText(COM_HEN)).toHaveCount(0)
      await expect(other.getByText('Sao là điểm của người lập danh sách, không phải sao Google.')).toBeVisible()
      await expect(other.getByRole('link', { name: 'Thêm quán' })).toHaveCount(0)
      await expect(other.getByRole('button', { name: 'Chia sẻ danh sách' })).toHaveCount(0)
      await expect(other.getByRole('button', { name: 'Tùy chọn danh sách' })).toHaveCount(0)
      await expect(other.getByRole('radio', { name: /^Muốn thử/ })).toHaveCount(0)
      await expect(other.getByRole('region', { name: 'Giữ link sửa này' })).toHaveCount(0)
      await shot(other, info, '09-nguoi-xem')

      // Server không gửi quán muốn thử hay đang ẩn, không chỉ giao diện giấu đi.
      const sent = await rpc<{ role: string; list: object; places: object[] }>('pl_get_list', { p_token: viewToken })
      expect(sent.role).toBe('view')
      expect(Object.keys(sent.list).sort()).toEqual(['id', 'title'])
      expect(sent.places).toHaveLength(2)
      for (const place of sent.places) expect(Object.keys(place).sort()).toEqual(VIEWER_PLACE_KEYS)

      // Tên và địa chỉ rất dài cũng không tràn ở trang người xem.
      const size = other.viewportSize()
      await other.setViewportSize({ width: 360, height: 740 })
      await expectNoSideScroll(other)
      await openPlace(other, LONG_NAME)
      await expectNoSideScroll(other)
      await other.getByRole('link', { name: 'Quay lại' }).click()
      if (size) await other.setViewportSize(size)

      await openPlace(other, BUN_BO)
      const placeId = new URL(other.url()).pathname.split('/').pop() ?? ''
      await expect(other.getByRole('link', { name: 'Sửa quán' })).toHaveCount(0)
      for (const name of ['Xóa quán', 'Xem thử thẻ', 'Đúng quán', 'Ẩn thẻ']) {
        await expect(other.getByRole('button', { name })).toHaveCount(0)
      }
      await expect(other.locator(`iframe[title="Thẻ Google Maps của ${BUN_BO}"]`)).toHaveCount(1)
      await expect(other.getByText('Đi sớm, trưa là hết')).toBeVisible()
      await expect(other.getByRole('link', { name: 'Xem trên Google Maps' })).toHaveAttribute('href', SHORT_LINK)

      const expected = `${new URL(viewLink).origin}/places/l/${viewToken}/p/${placeId}`
      await other.getByRole('button', { name: 'Gửi quán này' }).click()
      if (isMobile) await expect.poll(async () => (await readSharedLink(other))?.url).toBe(expected)
      else {
        await expect(other.getByText('Đã chép link quán')).toBeVisible()
        expect(await readClipboard(other)).toBe(expected)
      }

      await other.goto('/places')
      await expect(other.getByRole('heading', { name: /^Được gửi cho bạn/ })).toBeVisible()
      await expect(other.getByRole('heading', { name: /^Danh sách của bạn/ })).toHaveCount(0)
      await expect(other.getByRole('link', { name: new RegExp(LIST) })).toContainText('2 quán')

      // Gọi thẳng các hàm ghi bằng token xem đều bị từ chối, giao diện không phải lớp chặn duy nhất.
      const refused = { code: 'PL_LIST_NOT_FOUND', status: 404 }
      const writes: [string, Record<string, unknown>][] = [
        ['pl_save_place', { p_token: viewToken, p_place_id: randomUUID(), p_data: { name: 'Lén', city: 'Huế', status: 'eaten' } }],
        ['pl_delete_place', { p_token: viewToken, p_place_id: placeId }],
        ['pl_set_map_card', { p_token: viewToken, p_place_id: placeId, p_ok: false, p_expected_version: 1 }],
        ['pl_rename_list', { p_token: viewToken, p_title: 'Lén đổi' }],
        ['pl_rotate_view', { p_token: viewToken, p_expected_version: 1, p_op_id: randomUUID() }],
        ['pl_rotate_edit', { p_token: viewToken, p_new_token: randomBytes(18).toString('base64url') }],
        ['pl_delete_list', { p_token: viewToken }],
      ]
      for (const [fn, args] of writes) await expect(rpc(fn, args), fn).rejects.toMatchObject(refused)
      expect((await snapshot()).places).toHaveLength(4)

      // Máy này mở thêm link sửa: danh sách chỉ hiện một lần, ở phần của mình.
      const onlyOwned = async () => {
        await other.goto('/places')
        await expect(other.getByRole('heading', { name: /^Danh sách của bạn/ })).toBeVisible()
        await expect(other.getByRole('heading', { name: /^Được gửi cho bạn/ })).toHaveCount(0)
        await expect(other.getByRole('link', { name: new RegExp(LIST) })).toHaveCount(1)
      }
      await other.goto(`/places/l/${editToken}`)
      await expect(other).toHaveURL(OWNER_URL)
      await onlyOwned()
      // Đã giữ link sửa mà mở lại link xem: vẫn là danh sách của mình, không bị hạ xuống "chỉ xem".
      await other.goto(viewLink)
      await expect(other.getByText('Danh sách chỉ xem')).toBeVisible()
      await onlyOwned()
    } finally {
      await viewer.context.close()
    }
  })

  test('"Gửi quán này" chỉ có với quán đã ăn và không ẩn, và gửi link xem', async ({ page, context, isMobile }) => {
    if (isMobile) await stubNativeShare(page)
    else await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await openAsOwner(page, editToken, LIST)
    const send = page.getByRole('button', { name: 'Gửi quán này' })
    const back = page.getByRole('link', { name: 'Quay lại' })

    await openPlace(page, COM_HEN)
    await expect(page.getByText('Đang ẩn')).toBeVisible()
    await expect(send).toHaveCount(0)
    await back.click()

    await page.getByRole('radio', { name: /^Muốn thử/ }).click()
    await openPlace(page, CHE)
    await expect(send).toHaveCount(0)
    await back.click()

    await page.getByRole('radio', { name: /^Đã ăn/ }).click()
    await openPlace(page, BUN_BO)
    const placeId = new URL(page.url()).pathname.split('/').pop() ?? ''
    const expected = new URL(`/places/l/${viewToken}/p/${placeId}`, page.url()).toString()
    await send.click()
    if (isMobile) await expect.poll(async () => (await readSharedLink(page))?.url).toBe(expected)
    else await expect.poll(() => readClipboard(page)).toBe(expected)
  })

  test('link sửa mở ở máy mới: sang đường dẫn không chứa khóa, Back không quay về link có khóa', async ({ page }) => {
    await page.goto(`/places/l/${editToken}`)
    await expect(page).toHaveURL(OWNER_URL)
    expect(new URL(page.url()).pathname).toBe(listPath)
    await expect(page.getByRole('region', { name: 'Giữ link sửa này' })).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL('about:blank')
  })

  test('máy không giữ link sửa: trang của chủ chỉ cách dán link; dán link xem thì chỉ xem', async ({ page }, info) => {
    await page.goto(listPath)
    await expect(page.getByRole('heading', { name: 'Máy này chưa có link sửa' })).toBeVisible()
    await expect(page.getByText('bấm "Dán link"')).toBeVisible()
    await shot(page, info, '10-thieu-link-sua')

    await page.getByRole('link', { name: 'Về trang Quán ăn' }).click()
    await page.getByRole('button', { name: 'Dán link' }).click()
    const dialog = page.getByRole('dialog', { name: 'Dán link' })
    const input = dialog.getByLabel('Link danh sách')
    const open = dialog.getByRole('button', { name: 'Mở danh sách' })

    await input.fill(new URL(listPath, page.url()).toString())
    await open.click()
    await expect(dialog.getByText('Đây là địa chỉ trang của chủ, không có khóa trong đó.')).toBeVisible()
    await input.fill('xin chào, đây không phải link')
    await open.click()
    await expect(dialog.getByText('Đây không phải link danh sách quán ăn.')).toBeVisible()
    await input.fill(new URL('/places/l/AAAAAAAAAAAAAAAAAAAAAAAA', page.url()).toString())
    await open.click()
    await expect(dialog.getByText('Không tìm thấy danh sách.')).toBeVisible()

    // Link nằm giữa đoạn chat vẫn đọc được.
    await input.fill(`Xem nè: ${new URL(`/places/l/${viewToken}`, page.url()).toString()} nhé`)
    await open.click()
    await expect(page.getByText('Danh sách chỉ xem')).toBeVisible()

    await page.goto(listPath)
    await expect(page.getByRole('heading', { name: 'Máy này chỉ có link xem' })).toBeVisible()
    await page.getByRole('link', { name: 'Mở bằng link xem' }).click()
    await expect(page.getByRole('heading', { name: LIST })).toBeVisible()

    await page.goto('/places/l/AAAAAAAAAAAAAAAAAAAAAAAA')
    await expect(page.getByRole('heading', { name: 'Không tìm thấy danh sách' })).toBeVisible()
    await page.getByRole('button', { name: 'Dán link khác' }).click()
    await expect(page.getByRole('dialog', { name: 'Dán link' })).toBeVisible()
  })

  test('hai máy cùng sửa một quán: máy lưu sau được báo để xem lại, không đè im lặng', async ({ page, browser }, info) => {
    const note = 'Hỏi thêm ớt xanh'
    const dish = 'cơm hến đặc biệt'
    const openEdit = async (device: typeof page) => {
      await openAsOwner(device, editToken, LIST)
      await openPlace(device, COM_HEN)
      await device.getByRole('link', { name: 'Sửa quán' }).click()
      await expect(device.getByLabel('Tên quán')).toHaveValue(COM_HEN)
    }

    await openEdit(page)
    await page.getByLabel('Ghi chú').fill(note)

    // Máy thứ hai sửa ô khác và lưu trước.
    const second = await newDevice(browser)
    try {
      await openEdit(second.page)
      await second.page.getByLabel('Món nên gọi').fill(dish)
      await second.page.getByRole('button', { name: 'Lưu thay đổi' }).click()
      await expect(second.page.getByRole('heading', { name: COM_HEN, exact: true })).toBeVisible()
    } finally {
      await second.context.close()
    }

    await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(page.getByText('Quán này vừa được sửa ở máy khác. Form đã gộp bản mới nhất')).toBeVisible()
    await expect(page.getByLabel('Món nên gọi')).toHaveValue(dish)
    await expect(page.getByLabel('Ghi chú')).toHaveValue(note)
    await shot(page, info, '11-hai-may-cung-sua')
    // Chưa bấm lần nữa thì server vẫn là bản của máy kia.
    expect(await savedPlace(COM_HEN)).toMatchObject({ dish, note: null, hidden: true })

    await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(page.getByRole('heading', { name: COM_HEN, exact: true })).toBeVisible()
    expect(await savedPlace(COM_HEN)).toMatchObject({ dish, note, hidden: true })
  })

  test('xóa quán: hỏi lại, mất phản hồi thì bấm lại được', async ({ page }, info) => {
    const name = 'Quán sắp xóa'
    await rpc('pl_save_place', {
      p_token: editToken,
      p_place_id: randomUUID(),
      p_data: { name, city: 'Huế', status: 'eaten' },
    })
    await openAsOwner(page, editToken, LIST)
    await openPlace(page, name)
    const remove = page.getByRole('button', { name: 'Xóa quán' })
    const dialog = page.getByRole('dialog', { name: 'Xóa quán?' })

    await remove.click()
    await dialog.getByRole('button', { name: 'Hủy' }).click()
    await expect(dialog).toBeHidden()
    expect((await snapshot()).places).toHaveLength(5)

    await remove.click()
    await shot(page, info, '12-hoi-truoc-khi-xoa')
    const restore = await loseResponsesOf(page, 'pl_delete_place', 3)
    await dialog.getByRole('button', { name: 'Xóa quán' }).click()
    await expect(page.getByText(OFFLINE)).toBeVisible({ timeout: 15_000 })
    // Chưa biết đã xóa hay chưa: hộp còn đó để bấm lại.
    await expect(dialog).toBeVisible()
    await restore()
    await toastsGone(page)
    await dialog.getByRole('button', { name: 'Xóa quán' }).click()

    await expect(page).toHaveURL(OWNER_URL)
    await expect(placeRow(page, BUN_BO)).toBeVisible()
    await expect(placeRow(page, name)).toHaveCount(0)
    expect((await snapshot()).places).toHaveLength(4)
  })

  /** Một quán chỉ để xóa trong một test, không đụng tới các quán mà bước khác dựa vào. */
  const addThrowaway = async (name: string): Promise<string> => {
    const id = randomUUID()
    await rpc('pl_save_place', { p_token: editToken, p_place_id: id, p_data: { name, city: 'Huế', status: 'eaten' } })
    return id
  }

  // Trang của quán đã xóa mà còn trong lịch sử thì Back (kể cả Back của Android) ra "Không tìm thấy quán".
  test('xóa quán từ form sửa: Back không quay lại trang quán vừa xóa', async ({ page }) => {
    const name = 'Quán xóa từ form'
    await addThrowaway(name)
    await openAsOwner(page, editToken, LIST)
    // Đi từ trang module vào, để biết chắc Back từ danh sách phải ra đâu.
    await page.goto('/places')
    await page.getByRole('link', { name: new RegExp(LIST) }).click()
    await openPlace(page, name)
    await page.getByRole('link', { name: 'Sửa quán' }).click()

    await deleteFromForm(page)
    await expect(page.getByRole('heading', { name: LIST })).toBeVisible()
    await expect(placeRow(page, BUN_BO)).toBeVisible()
    await expect(placeRow(page, name)).toHaveCount(0)

    await page.goBack()
    await expect(page).toHaveURL(/\/places$/)
    await expect(page.getByRole('heading', { name: 'Quán ăn', exact: true })).toBeVisible()
  })

  // Mở thẳng trang quán thì trước nó không phải danh sách: app phải lùi về trang quán rồi thay nó bằng danh sách.
  test('xóa từ form sửa khi trang quán được mở thẳng: Back cũng không ra quán đã xóa', async ({ page }) => {
    const name = 'Quán mở thẳng'
    const id = await addThrowaway(name)
    await openAsOwner(page, editToken, LIST)
    await page.goto('/places')
    await page.goto(`${listPath}/p/${id}`)
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Sửa quán' }).click()

    await deleteFromForm(page)
    await expect(page.getByRole('heading', { name: LIST })).toBeVisible()
    await expect(placeRow(page, name)).toHaveCount(0)

    await page.goBack()
    await expect(page).toHaveURL(/\/places$/)
    await expect(page.getByRole('heading', { name: 'Quán ăn', exact: true })).toBeVisible()
  })

  // Máy khác xóa quán đang sửa. Thêm lại mà mất phản hồi, gõ tên một quán khác rồi trang tải lại: chữ vẫn còn, quán
  // vừa thêm lại không bị đè, và Back không ra trang của quán đã xóa.
  test('quán bị xóa ở máy khác: thêm lại mất phản hồi rồi tải lại, đổi sang tên khác không đè', async ({ page }) => {
    test.setTimeout(60_000)
    const first = 'Quán xóa ở máy khác'
    const second = 'Cà phê Muối'
    const id = await addThrowaway(first)
    await openAsOwner(page, editToken, LIST)
    await page.goto('/places')
    await page.getByRole('link', { name: new RegExp(LIST) }).click()
    await openPlace(page, first)
    await page.getByRole('link', { name: 'Sửa quán' }).click()
    await expect(page.getByRole('heading', { name: 'Sửa quán' })).toBeVisible()
    await page.getByLabel('Ghi chú').fill('đi sớm')
    await rpc('pl_delete_place', { p_token: editToken, p_place_id: id })

    await page.getByRole('button', { name: 'Lưu thay đổi' }).click()
    await expect(page.getByText('Quán này đã bị xóa ở máy khác.')).toBeVisible()
    const restore = await loseResponsesOf(page, 'pl_save_place', 3)
    await page.getByRole('button', { name: 'Lưu quán' }).click()
    await expect(page.getByText(OFFLINE)).toBeVisible({ timeout: 15_000 })
    await restore()

    await page.getByLabel('Tên quán').fill(second)
    await page.reload()
    await expect(page.getByText(`Lần bấm trước đã lưu quán "${first}".`)).toBeVisible()
    await expect(page.getByLabel('Tên quán')).toHaveValue(second)
    await expect(page.getByLabel('Ghi chú')).toHaveValue('đi sớm')
    await savePlace(page)
    await expect(placeRow(page, first)).toHaveCount(1)
    await expect(placeRow(page, second)).toHaveCount(1)

    await page.goBack()
    await expect(page).toHaveURL(/\/places$/)

    // Dọn để các bước sau đếm đúng số quán.
    for (const name of [first, second]) {
      const place = await savedPlace(name)
      if (place) await rpc('pl_delete_place', { p_token: editToken, p_place_id: place.id })
    }
  })

  test('"Mình đang ở đây": sai số trên 100 m không nhận, phải xác nhận rồi mới ghi', async ({ page, context }, info) => {
    test.setTimeout(60_000)
    await context.grantPermissions(['geolocation'])
    await openAsOwner(page, editToken, LIST)
    await openPlace(page, BUN_BO)
    await page.getByRole('link', { name: 'Sửa quán' }).click()

    // Edge headless quên vị trí giả lập của tab khi một khung khác origin (thẻ Google Maps ở trang quán) bị gỡ: lần hỏi
    // sau đó im cho tới khi quá giờ, kể cả trên trang trống. Vì vậy đặt vị trí sau khi khung đã đi. Máy thật không dính.
    await expect(page.getByRole('heading', { name: 'Sửa quán' })).toBeVisible()
    await expect(page.locator('iframe')).toHaveCount(0)
    await context.setGeolocation({ latitude: 16.463712, longitude: 107.590866, accuracy: 500 })

    await page.getByRole('button', { name: 'Mình đang ở đây' }).click()
    // Chờ lâu hơn 20 giây là mức app tự bỏ cuộc: máy bận thì vẫn qua, im hẳn thì hỏng kèm câu báo của app.
    await expect(page.getByText('Sai số khoảng 500 m')).toBeVisible({ timeout: 25_000 })
    await expect(page.getByText('Sai số trên 100 m nên chưa nhận.')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Dùng vị trí này' })).toHaveCount(0)

    await context.setGeolocation({ latitude: 16.463712, longitude: 107.590866, accuracy: 20 })
    await page.getByRole('button', { name: 'Thử lại' }).click()
    await expect(page.getByText('Sai số khoảng 20 m')).toBeVisible({ timeout: 25_000 })
    await expect(page.getByText('Người xem link cũng thấy điểm này.')).toBeVisible()
    await expect(page.getByText('Đã ghi vị trí')).toHaveCount(0)
    await shot(page, info, '13-vi-tri')
    await page.getByRole('button', { name: 'Dùng vị trí này' }).click()
    await expect(page.getByText('Đã ghi vị trí')).toBeVisible()
    await page.getByRole('button', { name: 'Lưu thay đổi' }).click()

    await expect(page.getByRole('link', { name: 'Chỉ đường' })).toHaveAttribute(
      'href',
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent('16.463712,107.590866')}`,
    )
    // Chỉ đổi tọa độ thì thẻ đã xác nhận vẫn giữ.
    await expect(page.getByText('Thẻ đang bật, ai xem được quán này cũng thấy.')).toBeVisible()
  })

  test('không vi phạm CSP, Google không nhận Referer, token không nằm trong request hay console', async ({ page, context, baseURL }) => {
    const appOrigin = new URL(baseURL ?? '').origin
    const holdsToken = (text: string) => [editToken, viewToken].some((token) => text.includes(token))
    const requests: Request[] = []
    context.on('request', (request) => requests.push(request))
    const problems: string[] = []
    const logged: string[] = []
    await page.exposeFunction('reportCspViolation', (detail: string) => {
      problems.push(detail)
    })
    await page.addInitScript(() => {
      document.addEventListener('securitypolicyviolation', (event) => {
        const report = (window as unknown as { reportCspViolation(detail: string): void }).reportCspViolation
        report(`${event.effectiveDirective} chặn ${event.blockedURI}`)
      })
    })
    page.on('console', (message) => {
      if (/Content Security Policy|Refused to/i.test(message.text())) problems.push(message.text())
      if (holdsToken(message.text())) logged.push(message.type())
    })
    // Đăng ký thêm một stub để đọc được danh sách request: route đăng ký sau được hỏi trước.
    const seen = await stubGoogle(context)

    const response = await page.goto('/places')
    const headers = response?.headers() ?? {}
    expect(headers['referrer-policy']).toBe('no-referrer')
    expect(headers['permissions-policy']).toContain('geolocation=(self)')
    expect(headers['content-security-policy']).toContain('frame-src https://www.google.com/maps/embed;')

    await openAsOwner(page, editToken, LIST)
    await openPlace(page, BUN_BO)
    await page.locator('iframe').scrollIntoViewIfNeeded()
    await expect(page.frameLocator('iframe').getByText('Thẻ giả')).toBeVisible()

    // Hai nút mở tab mới.
    for (const name of ['Xem trên Google Maps', 'Chỉ đường']) {
      const popup = context.waitForEvent('page')
      await page.getByRole('link', { name }).click()
      const opened = await popup
      await opened.waitForLoadState()
      await opened.close()
    }

    // Trang người xem cũng dưới cùng chính sách (mở link xem thì chỉ xem, kể cả ở máy đang giữ link sửa).
    await page.goto(`/places/l/${viewToken}`)
    await expect(page.getByText('Danh sách chỉ xem')).toBeVisible()

    expect(seen.length).toBeGreaterThanOrEqual(3)
    expect(seen.filter((request) => request.referer !== undefined)).toEqual([])
    expect(problems).toEqual([])

    // Token chỉ được nằm trong đường dẫn trang khi mở link chia sẻ. API gọi bằng POST (token trong body), Google và
    // Referer của mọi request không được mang nó.
    const leaks: string[] = []
    for (const request of requests) {
      const url = new URL(request.url())
      const referer = (await request.allHeaders().catch(() => request.headers()))['referer'] ?? ''
      if (holdsToken(referer)) leaks.push(`Referer của ${url.origin}`)
      if (url.origin !== appOrigin && holdsToken(request.url())) leaks.push(`URL tới ${url.origin}`)
    }
    expect(leaks).toEqual([])
    expect(logged).toEqual([])
    // Đối chứng: đã thật sự thấy lời gọi API, và phép dò token nhận ra được đường dẫn có token.
    expect(requests.some((request) => request.url().includes('/rest/v1/rpc/pl_get_list'))).toBe(true)
    expect(requests.some((request) => holdsToken(request.url()))).toBe(true)

    // Đối chứng: khung cố ý đặt referrerpolicy thì Referer đo được, nên phép kiểm Referer ở trên không rỗng.
    await page.evaluate(() => {
      const frame = document.createElement('iframe')
      frame.referrerPolicy = 'origin'
      frame.src = 'https://www.google.com/maps/embed?control=1'
      document.body.appendChild(frame)
    })
    await expect
      .poll(() => seen.find((request) => request.url.includes('control=1'))?.referer)
      .toBe(`${appOrigin}/`)
  })

  test('đổi link xem khi mất phản hồi: bấm lại không đổi hai lần, link cũ chết', async ({ page, browser }, info) => {
    await openAsOwner(page, editToken, LIST)
    const share = await openShare(page)
    const link = share.getByTestId('view-link')
    const oldLink = (await link.textContent()) ?? ''
    const before = (await snapshot()).list.view_version

    const restore = await loseResponsesOf(page, 'pl_rotate_view', 3)
    await confirmRotate(page, 'Đổi link xem')
    await expect(page.getByText('Chưa biết link đã đổi hay chưa.')).toBeVisible({ timeout: 15_000 })
    await shot(page, info, '14-doi-link-mat-phan-hoi')
    await restore()
    await toastsGone(page)

    await confirmRotate(page, 'Đổi link xem')
    await expect(page.getByText('Đã đổi link xem. Nhớ gửi lại link mới cho bạn bè.')).toBeVisible()
    await expect(link).not.toHaveText(oldLink)
    const after = (await snapshot()).list
    expect(after.view_version).toBe(before + 1)
    viewToken = after.view_token
    await expect(link).toHaveText(new URL(`/places/l/${viewToken}`, page.url()).toString())

    const viewer = await newDevice(browser)
    try {
      await viewer.page.goto(oldLink)
      await expect(viewer.page.getByRole('heading', { name: 'Không tìm thấy danh sách' })).toBeVisible()
      await viewer.page.goto(`/places/l/${viewToken}`)
      await expect(viewer.page.getByRole('heading', { name: LIST })).toBeVisible()
    } finally {
      await viewer.context.close()
    }
  })

  test('đổi link sửa khi mất phản hồi: bấm lại thành công, cả hai link cũ chết, nhắc giữ link lại', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write'])
    await openAsOwner(page, editToken, LIST)
    const reminder = page.getByRole('region', { name: 'Giữ link sửa này' })
    await reminder.getByRole('button', { name: 'Sao chép link sửa' }).click()
    await expect(reminder).toHaveCount(0)
    const share = await openShare(page)
    const oldEdit = editToken
    const oldView = viewToken

    const restore = await loseResponsesOf(page, 'pl_rotate_edit', 3)
    await confirmRotate(page, 'Đổi link sửa')
    await expect(page.getByText('Chưa biết link đã đổi hay chưa.')).toBeVisible({ timeout: 15_000 })
    await restore()
    await toastsGone(page)
    await confirmRotate(page, 'Đổi link sửa')
    await expect(page.getByText('Đã đổi cả hai link. Cất link sửa mới và gửi lại link xem.')).toBeVisible()
    await expect(share.getByTestId('view-link')).not.toContainText(oldView)

    await page.keyboard.press('Escape')
    await expect(share).toBeHidden()
    // Link đã chép trước đó không còn dùng được nên nhắc lại.
    await expect(reminder).toBeVisible()
    await reminder.getByRole('button', { name: 'Sao chép link sửa' }).click()
    await expect(reminder).toHaveCount(0)
    editToken = tokenOf(await readClipboard(page))
    expect(editToken).not.toBe(oldEdit)
    viewToken = (await snapshot()).list.view_token

    for (const dead of [oldEdit, oldView]) {
      await expect(rpc('pl_get_list', { p_token: dead })).rejects.toMatchObject({ code: 'PL_LIST_NOT_FOUND' })
    }
    await page.reload()
    await expect(page.getByRole('heading', { name: LIST })).toBeVisible()
  })
})

test('đổi tên rồi xóa danh sách', async ({ page, context }, info) => {
  await signIn(context)
  await page.goto('/places')
  await page.getByRole('button', { name: 'Tạo danh sách' }).click()
  const dialog = page.getByRole('dialog', { name: 'Tạo danh sách' })
  await dialog.getByLabel('Tên danh sách').fill('Danh sách tạm')
  await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
  await expect(page).toHaveURL(OWNER_URL)

  await page.getByRole('button', { name: 'Tùy chọn danh sách' }).click()
  await page.getByRole('menuitem', { name: 'Đổi tên danh sách' }).click()
  const rename = page.getByRole('dialog', { name: 'Đổi tên danh sách' })
  await rename.getByLabel('Tên danh sách').fill('Danh sách đổi tên')
  await rename.getByRole('button', { name: 'Lưu' }).click()
  await expect(page.getByRole('heading', { name: 'Danh sách đổi tên' })).toBeVisible()

  await page.getByRole('button', { name: 'Tùy chọn danh sách' }).click()
  await page.getByRole('menuitem', { name: 'Xóa danh sách' }).click()
  const confirm = page.getByRole('dialog', { name: 'Xóa danh sách?' })
  await expect(confirm).toBeVisible()
  await shot(page, info, '15-xoa-danh-sach')
  await confirm.getByRole('button', { name: 'Xóa danh sách' }).click()
  await expect(page.getByText('Đã xóa danh sách')).toBeVisible()
  await expect(page).toHaveURL(/\/places$/)
  await expect(page.getByText('Chưa có danh sách nào')).toBeVisible()
})

/**
 * Rớt mạng ngay sau khi server đã tạo: app báo lỗi, có mạng lại thì người dùng bấm "Tạo danh sách" lần nữa ở hộp còn mở.
 * Phải vẫn chỉ có một danh sách (hợp đồng mục 10: token được ghi xuống máy và gửi lại được).
 */
test('mất phản hồi khi tạo, có mạng lại rồi bấm tạo lần nữa: không thành hai danh sách', async ({ page, context }) => {
  await signIn(context)
  const sent = watchCreateTokens(page)
  await page.goto('/places')
  await page.getByRole('button', { name: 'Tạo danh sách' }).click()
  const dialog = page.getByRole('dialog', { name: 'Tạo danh sách' })
  await dialog.getByLabel('Tên danh sách').fill('Danh sách mất phản hồi')
  const restore = await loseResponsesOf(page, 'pl_create_list', 3)
  await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
  await expect(dialog.getByText(OFFLINE)).toBeVisible({ timeout: 15_000 })
  await restore()

  await context.setOffline(true)
  await context.setOffline(false)
  // Có mạng lại thì app hỏi server về lần tạo còn dở và có thể ghi nhớ danh sách ngay. Chờ việc đó nếu nó xảy ra; không
  // xảy ra cũng được, miễn bấm lại không ra thêm danh sách.
  await page
    .waitForFunction(() => (localStorage.getItem('callone:places:lists') ?? '[]') !== '[]', undefined, { timeout: 3_000 })
    .catch(() => undefined)
  await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
  await expect(page).toHaveURL(OWNER_URL)

  const tokens = await savedTokens(page)
  for (const token of tokens) await rpc('pl_delete_list', { p_token: token }).catch(() => undefined)
  expect(tokens.length, 'một lần tạo chỉ được ra một danh sách').toBe(1)
  // Máy chỉ nhớ một danh sách chưa đủ: danh sách thứ hai có thể nằm lại trên server mà không ai giữ khóa.
  expect([...sent], 'mọi lần gửi phải cùng một token').toEqual(tokens)
})

/** Như trên, nhưng trang được tải lại trước khi bấm lần nữa: lúc đó app đã tự tìm thấy danh sách. */
test('mất phản hồi khi tạo rồi tải lại trang: bấm tạo lần nữa vẫn là danh sách đó', async ({ page, context }) => {
  await signIn(context)
  const title = 'Danh sách tải lại'
  const sent = watchCreateTokens(page)
  await page.goto('/places')
  await page.getByRole('button', { name: 'Tạo danh sách' }).click()
  const dialog = page.getByRole('dialog', { name: 'Tạo danh sách' })
  await dialog.getByLabel('Tên danh sách').fill(title)
  // Chặn cả câu hỏi "tạo được chưa" cho tới lúc tải lại, để lần tạo chắc chắn còn dở khi trang mở lại.
  await page.route('**/rest/v1/rpc/pl_get_lists', (route) => route.abort('failed'))
  const restore = await loseResponsesOf(page, 'pl_create_list', 3)
  await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
  await expect(dialog.getByText(OFFLINE)).toBeVisible({ timeout: 15_000 })
  await restore()
  await page.unroute('**/rest/v1/rpc/pl_get_lists')

  await page.reload()
  await expect(page.getByRole('link', { name: new RegExp(title) })).toBeVisible()
  await page.getByRole('button', { name: 'Tạo danh sách' }).click()
  // Hộp còn điền sẵn tên của lần tạo dở: bấm tạo phải mở đúng danh sách vừa tìm thấy.
  await expect(dialog.getByLabel('Tên danh sách')).toHaveValue(title)
  await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
  await expect(page).toHaveURL(OWNER_URL)

  const tokens = await savedTokens(page)
  for (const token of tokens) await rpc('pl_delete_list', { p_token: token }).catch(() => undefined)
  expect(tokens.length, 'một lần tạo chỉ được ra một danh sách').toBe(1)
  expect([...sent], 'mọi lần gửi phải cùng một token').toEqual(tokens)
})

test('hồ sơ công khai: người lạ xem được, máy khác cùng tài khoản sửa được, chuyển riêng tư thì ẩn', async ({ page, context, browser }) => {
  await page.goto('/places')
  await expect(page.getByRole('button', { name: 'Đăng nhập bằng Google' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Tạo danh sách' })).toHaveCount(0)

  const session = await signIn(context)
  await page.reload()
  await page.getByRole('button', { name: 'Tạo danh sách' }).click()
  const dialog = page.getByRole('dialog', { name: 'Tạo danh sách' })
  await dialog.getByLabel('Tên danh sách').fill('Danh sách công khai')
  await dialog.getByRole('button', { name: 'Tạo danh sách' }).click()
  await expect(page).toHaveURL(OWNER_URL)
  const ownerPath = new URL(page.url()).pathname
  await startAdding(page, COM_HEN)
  await pickCity(page, 'hue', 'Huế')
  await savePlace(page)
  const profilePath = `/places/u/${session.user.id}`

  const stranger = await newDevice(browser)
  await stranger.page.goto(profilePath)
  await expect(placeRow(stranger.page, COM_HEN)).toBeVisible()

  const second = await newDevice(browser)
  await signIn(second.context, session)
  await second.page.goto(ownerPath)
  await expect(placeRow(second.page, COM_HEN)).toBeVisible()
  await second.page.getByRole('button', { name: 'Chia sẻ hồ sơ' }).click()
  await expect(second.page.getByTestId('profile-link')).toContainText(profilePath)

  await page.goto('/places')
  await page.getByRole('switch', { name: 'Hồ sơ công khai' }).click()
  await expect(page.getByRole('switch', { name: 'Hồ sơ công khai' })).not.toBeChecked()
  await stranger.page.reload()
  await expect(stranger.page.getByText('Không xem được hồ sơ')).toBeVisible()

  await page.goto(ownerPath)
  await page.getByRole('button', { name: 'Tùy chọn danh sách' }).click()
  await page.getByRole('menuitem', { name: 'Xóa danh sách' }).click()
  await page.getByRole('dialog', { name: 'Xóa danh sách?' }).getByRole('button', { name: 'Xóa danh sách' }).click()
  await expect(page).toHaveURL(/\/places$/)
  await stranger.context.close()
  await second.context.close()
})

/** Ba nút chỉ hiện khi có trục trặc trên trang Quán ăn cũng phải đủ cao để bấm bằng ngón tay (ui-spec mục 4: 40px). */
test('trang Quán ăn: "Tải lại trang", "Thử lại" và "Xóa khỏi máy" cao ít nhất 40px', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 740 })
  const title = 'Danh sách đã đổi link từ lâu'
  // Một link xem không mở được nữa, đã nằm sẵn trên máy.
  const entry = {
    listId: randomUUID(),
    role: 'view',
    token: randomBytes(18).toString('base64url'),
    title,
    lastOpenedAt: 1,
    editLinkSaved: false,
  }
  await page.addInitScript((lists) => localStorage.setItem('callone:places:lists', lists), JSON.stringify([entry]))
  const expectTall = async (name: string) => {
    const button = page.getByRole('button', { name })
    await expect(button).toBeVisible({ timeout: 15_000 })
    expect((await button.boundingBox())?.height, `chiều cao nút "${name}"`).toBeGreaterThanOrEqual(40)
  }
  const summaries = '**/rest/v1/rpc/pl_get_lists'

  // App cũ hơn server: PostgREST báo không có hàm.
  await page.route(summaries, (route) =>
    route.fulfill({
      status: 404,
      headers: { 'access-control-allow-origin': '*' },
      json: { code: 'PGRST202', message: 'Could not find the function', details: null, hint: null },
    }),
  )
  await page.goto('/places')
  await expectTall('Tải lại trang')

  await page.unroute(summaries)
  await page.route(summaries, (route) => route.abort('failed'))
  await page.reload()
  await expectTall('Thử lại')

  await page.unroute(summaries)
  await page.getByRole('button', { name: 'Thử lại' }).click()
  await expectTall(`Xóa ${title} khỏi máy này`)
  await expectNoSideScroll(page)
  await shot(page, info, '16-khong-con-mo-duoc')
})
