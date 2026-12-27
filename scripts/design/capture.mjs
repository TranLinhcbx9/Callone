/**
 * Chụp ảnh các mockup trong /dev bằng Edge có sẵn (không tải trình duyệt). Module Học tiếng Anh chụp thẳng trang thật
 * với dữ liệu mẫu ghi sẵn vào localStorage (trường storage).
 * Cần dev server đang chạy: npx vite --port 5180 --strictPort
 *
 * Chạy:  npm run design:shots                 chụp tất cả
 *        npm run design:shots -- group        chỉ chụp ảnh có chữ "group" trong tên file
 *        SHOTS_BASE=http://localhost:5180 đổi địa chỉ dev server
 * Ảnh lưu ở docs/design/screenshots/.
 */
import { mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { chromium } from '@playwright/test'

const BASE = process.env.SHOTS_BASE ?? 'http://localhost:5180'
const OUT = fileURLToPath(new URL('../../docs/design/screenshots/', import.meta.url))
const filters = process.argv.slice(2).filter((arg) => !arg.startsWith('-'))

const MOBILE = { width: 390, height: 844 }
const DESKTOP = { width: 1280, height: 800 }

/**
 * Mỗi mục: tên file (không đuôi), đường dẫn, kích thước, chế độ sáng/tối.
 * full: chụp cả trang dài thay vì chỉ phần nhìn thấy.
 * click: chuỗi CSS hoặc chữ trên nút cần bấm trước khi chụp (mở hộp thoại).
 * prepare: hàm thao tác thêm trên trang trước khi chụp.
 * storage: dữ liệu ghi vào localStorage của module Học tiếng Anh trước khi mở trang.
 */
const LIGHT = { schemes: ['light'] }

/** Ngày theo giờ Việt Nam, cách hôm nay delta ngày, để ảnh có từ "đến hạn hôm nay" dù chụp ngày nào. */
const day = (delta) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date(Date.now() + delta * 86_400_000))
const learning = (box, due, since = -20) => ({ status: 'learning', box, due: day(due), since: day(since) })

/** Người đã học một thời gian: có từ đến hạn, từ tự thêm, chuỗi 4 ngày. */
const LEARNER = {
  progress: {
    rice: learning(4, 0),
    water: learning(2, 0),
    bread: learning(1, -1),
    meat: learning(3, 0),
    milk: learning(6, 9),
    coffee: learning(5, 4),
    hello: { status: 'known', since: day(-3) },
  },
  words: [{ id: 'mau-1', en: 'deploy', vi: 'đưa lên chạy thật', example: 'We deploy on Friday.', exampleVi: 'Thứ Sáu chúng mình đưa lên.', topicId: 'mine' }],
  days: [day(-4), day(-3), day(-2), day(-1)],
  talk: { meeting: { done: day(-2), best: 5, total: 6 }, repeat: { done: day(-1), best: 6, total: 6 } },
}

/** Vào khung chat và chọn sai một câu, để thấy lý do. */
async function openTalk(page) {
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'Bắt đầu', exact: true }).click()
  await page.waitForTimeout(400)
  await page.getByRole('button', { name: 'I like iced coffee very much.' }).click()
}

/** Trả lời một câu chọn: bấm lựa chọn đầu tiên. */
async function pickFirst(page) {
  await page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button').first().click()
}

/** Đi hết một bài của người mới: nhớ nghĩa ở thẻ giới thiệu, trả lời đúng cả, trừ câu đầu để có mục "Cần xem lại". */
async function playLesson(page) {
  const done = page.getByRole('heading', { name: 'Xong bài' })
  const card = page.getByTestId('lesson-card')
  const meanings = new Map()
  let missed = false
  for (let i = 0; i < 80 && !(await done.isVisible()); i++) {
    const id = await card.getAttribute('data-word')
    if ((await card.getAttribute('data-kind')) === 'intro') {
      meanings.set(id, await card.locator('p.text-title').innerText())
    } else {
      const options = page.getByRole('group', { name: 'Lựa chọn' }).getByRole('button')
      const labels = await options.allInnerTexts()
      const right = labels.findIndex((label) => label.trim() === meanings.get(id))
      await options.nth(missed ? right : (right + 1) % labels.length).click()
      missed = true
    }
    // App bỏ qua cú chạm đến quá sát lần đổi thẻ (chống bấm đúp).
    await page.waitForTimeout(400)
    await page.getByRole('button', { name: 'Tiếp tục', exact: true }).click()
  }
}

/** Mọi từ mới trong ngày đã học: trang chính báo xong. */
const FINISHED = {
  progress: Object.fromEntries(['hello', 'goodbye', 'please', 'thank you', 'sorry'].map((id) => [id, learning(1, 1, 0)])),
  days: [day(-2), day(-1), day(0)],
}
const screens = [
  ['01-home', '/dev/mockups/home', { desktop: true }],
  ['02-bill-split-home', '/dev/mockups/bill-split-home', { ...LIGHT }],
  ['03-bill-split-home-empty', '/dev/mockups/bill-split-home-empty', { ...LIGHT }],
  ['04-create-group', '/dev/mockups/create-group', { ...LIGHT }],
  ['05-who-am-i', '/dev/mockups/who-am-i', {}],
  ['06-group-expenses', '/dev/mockups/group-expenses', { full: true, desktop: true }],
  ['07-group-balances', '/dev/mockups/group-balances', { full: true }],
  ['08-group-members', '/dev/mockups/group-members', { full: true, ...LIGHT }],
  ['09-expense-form-equal', '/dev/mockups/expense-form', { full: true }],
  ['10-expense-form-exact', '/dev/mockups/expense-form-exact', { full: true }],
  ['11-expense-form-errors', '/dev/mockups/expense-form-errors', { full: true, ...LIGHT }],
  ['12-vietqr', '/dev/mockups/vietqr', { desktop: true }],
  ['13-member-form', '/dev/mockups/member-form', { ...LIGHT }],
  ['14-bank-picker', '/dev/mockups/member-form', { ...LIGHT, click: '#member-bank' }],
  ['15-share-link', '/dev/mockups/share-link', { ...LIGHT }],
  ['16-delete-group', '/dev/mockups/delete-group', { ...LIGHT }],
  ['17-group-not-found', '/dev/mockups/group-not-found', { ...LIGHT }],
  ['18-group-loading', '/dev/mockups/group-loading', { ...LIGHT }],
  // 19 và 20 là ảnh font và UI kit ở __extraShots bên dưới.
  ['21-journal-write', '/dev/mockups/journal-write', {}],
  ['22-journal-chat', '/dev/mockups/journal-chat', {}],
  ['23-journal-connect', '/dev/mockups/journal-connect', { ...LIGHT }],
  ['24-journal-save-error', '/dev/mockups/journal-save-error', { ...LIGHT }],
  ['25-journal-entries', '/dev/mockups/journal-entries', { ...LIGHT }],
  ['26-journal-account', '/dev/mockups/journal-write', { ...LIGHT, click: '[aria-label="Tài khoản Google"]' }],
  ['27-english-home', '/english', { storage: LEARNER, desktop: true }],
  ['28-english-new-word', '/english/learn', { ...LIGHT }],
  ['29-english-question', '/english/learn', { storage: { progress: { water: learning(1, 0) } }, prepare: pickFirst }],
  ['30-english-type', '/english/learn', { ...LIGHT, storage: { progress: { rice: learning(4, 0) } } }],
  ['31-english-summary', '/english/learn', { ...LIGHT, prepare: playLesson }],
  ['32-english-done', '/english', { ...LIGHT, storage: FINISHED }],
  ['33-english-words', '/english/words', { ...LIGHT, storage: LEARNER }],
  ['34-english-word', '/english/words/food', { ...LIGHT, storage: LEARNER, click: 'text=rice' }],
  ['35-english-talk', '/english/talk', { storage: LEARNER }],
  ['36-english-talk-lesson', '/english/talk/coffee', { prepare: openTalk }],
  ['37-english-phrases', '/english/phrases', { storage: LEARNER }],
  ['38-english-phrase-tiles', '/english/phrases/review', { ...LIGHT, storage: { phrases: { 'coffee/can-i-have': learning(1, 0) } } }],
  ['39-english-listen', '/english/listen', { ...LIGHT }],
  ['40-english-quick', '/english/quick', { ...LIGHT }],
  ['41-english-speak', '/english/speak', { ...LIGHT }],
  ['42-english-speak-intro', '/english/speak/coffee', { ...LIGHT }],
  ['43-english-dictation', '/english/dictation', { ...LIGHT }],
  ['44-english-dictation-scene', '/english/dictation/plant', { ...LIGHT }],
]

/** Ảnh so sánh font: cả trang, khổ máy tính và điện thoại. */
globalThis.__extraShots = [
  { file: '19-fonts-desktop-light', path: '/dev/fonts', scheme: 'light', size: DESKTOP, full: true, wait: 900 },
  { file: '20-ui-kit-desktop-light', path: '/dev/ui', scheme: 'light', size: DESKTOP, full: true },
]

const shots = []
for (const [name, path, options = {}] of screens) {
  for (const scheme of options.schemes ?? ['light', 'dark']) {
    shots.push({ file: `${name}-mobile-${scheme}`, path, scheme, size: MOBILE, ...options })
  }
  if (options.desktop) {
    for (const scheme of options.desktopSchemes ?? ['light']) {
      shots.push({ file: `${name}-desktop-${scheme}`, path, scheme, size: DESKTOP, ...options, full: false })
    }
  }
}
for (const extra of globalThis.__extraShots ?? []) shots.push(extra)

mkdirSync(OUT, { recursive: true })
const selected = shots.filter((shot) => filters.length === 0 || filters.some((f) => shot.file.includes(f)))
if (selected.length === 0) {
  console.log('Không có ảnh nào khớp bộ lọc:', filters.join(', '))
  process.exit(1)
}

const browser = await chromium.launch({ channel: 'msedge', args: ['--hide-scrollbars'] })
let failed = 0
try {
  for (const shot of selected) {
    const mobile = shot.size.width < 600
    const context = await browser.newContext({
      viewport: shot.size,
      deviceScaleFactor: mobile ? 2 : 1,
      isMobile: mobile,
      hasTouch: mobile,
      colorScheme: shot.scheme,
      locale: 'vi-VN',
      timezoneId: 'Asia/Ho_Chi_Minh',
      reducedMotion: 'reduce',
    })
    if (shot.storage) {
      await context.addInitScript((entries) => {
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(`callone:english:${key}`, JSON.stringify(value))
      }, shot.storage)
    }
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (error) => errors.push(error.message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    try {
      await page.goto(BASE + shot.path, { waitUntil: 'networkidle' })
      await page.evaluate(() => document.fonts.ready)
      if (shot.click) {
        const target = shot.click.startsWith('text=') ? page.getByText(shot.click.slice(5), { exact: true }).first() : page.locator(shot.click).first()
        await target.click()
      }
      if (shot.prepare) await shot.prepare(page)
      await page.waitForTimeout(shot.wait ?? 350)
      if (shot.full) {
        // Kéo cao khung nhìn bằng cả trang để thanh cố định ở chân (nút nổi, thanh Lưu) nằm đúng cuối ảnh.
        const height = await page.evaluate(() => Math.ceil(document.documentElement.scrollHeight))
        await page.setViewportSize({ width: shot.size.width, height: Math.max(height, shot.size.height) })
        await page.waitForTimeout(250)
      }
      await page.screenshot({ path: `${OUT}${shot.file}.png` })
      console.log(`ok  ${shot.file}.png${errors.length ? `  (lỗi console: ${errors[0].slice(0, 120)})` : ''}`)
    } catch (error) {
      failed++
      console.log(`LỖI ${shot.file}: ${String(error).split('\n')[0]}`)
    } finally {
      await context.close()
    }
  }
} finally {
  await browser.close()
}
if (filters.length === 0 && !failed) {
  const { updateGallery } = await import('./gallery.mjs')
  updateGallery()
}
process.exit(failed ? 1 : 0)
