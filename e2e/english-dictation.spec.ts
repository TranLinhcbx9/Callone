import { expect, test, type Page } from '@playwright/test'
import { lostKeys } from '@/modules/english/features/dictation/content/scenes/lost-keys'
import { plant } from '@/modules/english/features/dictation/content/scenes/plant'
import type { Scene } from '@/modules/english/features/dictation/content/types'
import { wordsOf } from '@/modules/english/domain/tiles'
import { todayIsoDate } from '@/shared/lib/date'
import { fakeSpeech, watchProblems } from './support/english'

// Nghe chép qua giao diện thật, máy đọc được thay bằng bản giả. Không cần mạng hay Supabase.
// Lời thoại, tên và số câu lấy từ file cảnh, để sửa cảnh không phải sửa test.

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
const FILLER = /^(oh|um|uh|ah|hmm)$/i
const VIETNAMESE = 'Bàn phím đang gõ tiếng Việt. Chuyển sang tiếng Anh rồi sửa lại.'

const en = plant.lines.map((line) => line.en)

/** Số từ được tính điểm của một câu: không kể từ đệm. */
const countWords = (sentence: string) => wordsOf(sentence).filter((word) => !FILLER.test(word)).length
const totalWords = (scene: Scene) => scene.lines.reduce((sum, line) => sum + countWords(line.en), 0)
const percent = (points: number, max: number) => Math.round((points / max) * 100)

// Câu bỏ sót khi chép cả đoạn, và một từ dài (chỉ xuất hiện một lần) ở câu khác bị gõ thiếu chữ cuối: "gần đúng".
const SKIPPED = 8
const allWords = en.flatMap((sentence) => sentence.match(/[A-Za-z]+/g) ?? []).map((word) => word.toLowerCase())
const near = en
  .flatMap((sentence, line) => (sentence.match(/(?<![A-Za-z'])[a-z]{5,}(?![A-Za-z'])/g) ?? []).map((word) => ({ line, word })))
  .find(({ line, word }) => line !== SKIPPED && allWords.filter((other) => other === word).length === 1)!

/** Cả cảnh plant, thiếu một câu và gõ thiếu một chữ ở câu khác. */
const flawed = en
  .map((sentence, i) => (i === near.line ? sentence.replace(near.word, near.word.slice(0, -1)) : sentence))
  .filter((_, i) => i !== SKIPPED)
  .join('\n')
const FLAWED_PERCENT = percent(totalWords(plant) - countWords(en[SKIPPED]!) - 0.5, totalWords(plant))

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const passage = (page: Page) => page.getByRole('textbox', { name: 'Chép cả cảnh' })
const field = (page: Page, scene: Scene, i: number) =>
  page.getByRole('textbox', { name: `Chép câu ${i + 1}, ${scene.cast[scene.lines[i]!.who]} nói` })
const resultHeading = (page: Page) => page.getByRole('heading', { name: 'Kết quả' })
const dialog = (page: Page) => page.getByRole('alertdialog')

async function tap(page: Page, name: string) {
  // Phải thấy nút rồi mới nghỉ: máy chậm thì nhịp nghỉ có thể trôi hết trước khi màn hiện ra.
  await expect(button(page, name)).toBeVisible()
  await page.waitForTimeout(PAUSE)
  await button(page, name).click()
}

async function stored<T>(page: Page, key: string): Promise<T | null> {
  return page.evaluate((name) => JSON.parse(localStorage.getItem(`callone:english:${name}`) ?? 'null') as never, key)
}

interface Saved {
  drafts: Record<string, { first: string[]; passage: string }>
  done: Record<string, { best: number; date: string }>
}

const saved = (page: Page) => stored<Saved>(page, 'dictation')
const days = async (page: Page) => (await stored<string[]>(page, 'days')) ?? []

const openScene = (page: Page, scene: Scene) => page.goto(`/english/dictation/${scene.id}`)

async function startWhole(page: Page) {
  await openScene(page, plant)
  await tap(page, 'Bắt đầu chép')
  await expect(passage(page)).toBeVisible()
}

/** Chép cả đoạn (thiếu một câu, sai một chữ) rồi chấm, tới màn sửa. */
async function checkFlawed(page: Page) {
  await passage(page).fill(flawed)
  await tap(page, 'Chấm bài')
  await expect(page.getByRole('heading', { name: new RegExp(`^${FLAWED_PERCENT}%`) })).toBeVisible()
}

test('cả đoạn: chấm, câu trọn bị khóa, sửa từng ô rồi xem kết quả; điểm và ngày học còn sau khi tải lại', async ({ page }) => {
  await fakeSpeech(page)
  await page.goto('/english')
  await page.getByRole('link', { name: /^Nghe chép/ }).click()
  await page.getByRole('link', { name: new RegExp(plant.title) }).click()
  await expect(page.getByText(plant.setting)).toBeVisible()
  // Chưa chép gì thì chưa được thấy lời thoại.
  await expect(page.locator('body')).not.toContainText(en[0]!)
  await tap(page, 'Bắt đầu chép')
  await checkFlawed(page)

  // Chỉ hai câu có lỗi còn ô sửa, điền sẵn chữ đã gõ; các câu khác đã khóa.
  await expect(page.getByRole('textbox')).toHaveCount(2)
  await expect(page.getByRole('listitem').filter({ hasText: 'câu đúng' })).toHaveCount(en.length - 2)
  await expect(field(page, plant, SKIPPED)).toHaveValue('')
  await expect(field(page, plant, near.line)).toHaveValue(en[near.line]!.replace(near.word, near.word.slice(0, -1)))
  // Đáp án không lộ.
  await expect(page.locator('body')).not.toContainText(en[SKIPPED]!)
  await expect(page.locator('body')).not.toContainText(near.word)

  const missed = page.getByRole('listitem').filter({ has: field(page, plant, SKIPPED) })
  await expect(missed.getByText('thiếu một từ')).toHaveCount(countWords(en[SKIPPED]!))
  const initial = missed.getByText(en[SKIPPED]!.charAt(0), { exact: true })
  await expect(initial).toHaveCount(0)
  await button(page, 'Gợi ý chữ đầu').click()
  await expect(initial.first()).toBeVisible()

  await field(page, plant, SKIPPED).fill(en[SKIPPED]!)
  await field(page, plant, near.line).fill(en[near.line]!)
  await tap(page, 'Chấm lại')

  await expect(resultHeading(page)).toBeVisible()
  await expect(page.getByText(`Lần đầu ${FLAWED_PERCENT}%, sau khi sửa 100%`)).toBeVisible()
  await expect(page.getByRole('button', { name: /^Chép lại \d+ câu/ })).toHaveCount(0)
  await expect(page.getByText(en[SKIPPED]!)).toBeVisible()
  expect((await saved(page))!.drafts).toEqual({})

  await page.reload()
  await expect(button(page, 'Bắt đầu chép')).toBeVisible()
  await page.goto('/english/dictation')
  await expect(page.getByRole('link', { name: new RegExp(plant.title) })).toContainText(`${FLAWED_PERCENT}%`)
  expect((await saved(page))!.done[plant.id]).toEqual({ best: FLAWED_PERCENT, date: todayIsoDate() })
  expect(await days(page)).toContain(todayIsoDate())
})

test('từng câu: trọn cảnh bằng Enter, có một câu kiểm tra lại; bàn phím giữ nguyên khi sang câu', async ({ page }) => {
  const speech = await fakeSpeech(page)
  const lines = lostKeys.lines.map((line) => line.en)
  const retried = 1
  const half = lines[retried]!.split(' ').slice(0, 2).join(' ')

  await openScene(page, lostKeys)
  await page.getByRole('radio', { name: 'Từng câu' }).click()
  await tap(page, 'Bắt đầu chép')

  for (let i = 0; i < lines.length; i++) {
    const box = field(page, lostKeys, i)
    await expect(box).toBeVisible()
    await expect(page.getByText(`${i + 1}/${lines.length}`, { exact: true })).toBeVisible()
    // Câu mới tự được đọc.
    await expect.poll(speech.spoken).toContain(lines[i])
    // Từ câu hai trở đi ô chữ vẫn giữ focus, nên bàn phím điện thoại không đóng.
    if (i > 0) await expect(box).toBeFocused()

    if (i === retried) {
      await box.fill(half)
      await box.press('Enter')
      await expect(button(page, 'Kiểm tra lại')).toBeVisible()
      await expect(page.locator('body')).not.toContainText(lines[i]!)
    }
    await box.fill(lines[i]!)
    await box.press('Enter')
    if (i === lines.length - 1) break
    await expect(button(page, 'Câu tiếp')).toBeVisible()
    // Câu đã chốt thì không sửa được nữa.
    await box.pressSequentially('x')
    await expect(box).toHaveValue(lines[i]!)
    // Xen kẽ hai cách sang câu: nút và Enter.
    if (i % 2 === 0) await tap(page, 'Câu tiếp')
    else await box.press('Enter')
  }

  await tap(page, 'Xem kết quả')
  const total = totalWords(lostKeys)
  const first = percent(total - countWords(lines[retried]!) + 2, total)
  await expect(page.getByText(`Lần đầu ${first}%, sau khi sửa 100%`)).toBeVisible()
  expect((await saved(page))!.done[lostKeys.id]!.best).toBe(first)
  expect((await saved(page))!.drafts).toEqual({})
  expect(await days(page)).toContain(todayIsoDate())
})

test('tải lại trước lần chấm đầu: báo đang dở và "Chép tiếp" trả lại chữ đã gõ', async ({ page }) => {
  await fakeSpeech(page)
  await startWhole(page)
  await passage(page).fill('sam i am home\nhow is')
  // Tải lại ngay, không chờ hết nhịp ghi.
  await page.reload()

  await page.goto('/english')
  await expect(page.getByRole('link', { name: /^Nghe chép/ })).toContainText('Đang chép dở')
  await page.goto('/english/dictation')
  await expect(page.getByRole('link', { name: new RegExp(plant.title) })).toContainText('Đang dở')

  await openScene(page, plant)
  await tap(page, 'Chép tiếp')
  await expect(passage(page)).toHaveValue('sam i am home\nhow is')
})

test('tải lại sau lần chấm đầu: trở về màn sửa, câu trọn vẫn khóa', async ({ page }) => {
  await fakeSpeech(page)
  await startWhole(page)
  await checkFlawed(page)
  await page.reload()

  await tap(page, 'Chép tiếp')
  await expect(page.getByRole('heading', { name: new RegExp(`^${FLAWED_PERCENT}%`) })).toBeVisible()
  await expect(page.getByRole('textbox')).toHaveCount(2)
  await expect(page.getByRole('listitem').filter({ hasText: 'câu đúng' })).toHaveCount(en.length - 2)
})

test('xem đáp án khi chưa chấm: không điểm, không ngày học, không còn nháp; chép lại cũng không ghi gì', async ({ page }) => {
  await fakeSpeech(page)
  await startWhole(page)
  await passage(page).fill(en[0]!)
  await tap(page, 'Xem đáp án')
  await dialog(page).getByRole('button', { name: 'Thôi' }).click()
  await expect(passage(page)).toHaveValue(en[0]!)

  await tap(page, 'Xem đáp án')
  await dialog(page).getByRole('button', { name: 'Xem đáp án' }).click()
  await expect(resultHeading(page)).toBeVisible()
  await expect(page.getByText(/^Lần đầu/)).toHaveCount(0)
  await expect(page.getByText(en[SKIPPED]!)).toBeVisible()
  await expect(page.getByText('Bạn chưa chép câu này')).toHaveCount(en.length - 1)
  expect(await saved(page)).toMatchObject({ drafts: {}, done: {} })
  expect(await days(page)).toEqual([])

  await tap(page, `Chép lại ${en.length - 1} câu chưa trọn`)
  await field(page, plant, 1).fill(en[1]!)
  await field(page, plant, 1).press('Enter')
  await expect(button(page, 'Câu tiếp')).toBeVisible()
  expect(await saved(page)).toMatchObject({ drafts: {}, done: {} })
  expect(await days(page)).toEqual([])
})

test('gõ chữ tiếng Việt thì được báo ngay và "Chấm bài" không chấm', async ({ page }) => {
  await fakeSpeech(page)
  await startWhole(page)
  await passage(page).fill('tôi đi')
  await expect(page.getByText(VIETNAMESE)).toBeVisible()
  await tap(page, 'Chấm bài')
  await expect(passage(page)).toHaveValue('tôi đi')
  await expect.poll(async () => (await saved(page))?.drafts[plant.id]?.first).toEqual([])

  await passage(page).fill(en.join(' '))
  await expect(page.getByText(VIETNAMESE)).toHaveCount(0)
  await tap(page, 'Chấm bài')
  await expect(page.getByText('Lần đầu 100%, sau khi sửa 100%')).toBeVisible()
})

test('đổi cách chép hoặc làm lại khi đang dở đều phải xác nhận', async ({ page }) => {
  await fakeSpeech(page)
  await startWhole(page)
  await passage(page).fill('sam i am home')
  await page.getByRole('link', { name: 'Đóng' }).click()
  await page.getByRole('link', { name: new RegExp(plant.title) }).click()

  await page.getByRole('radio', { name: 'Từng câu' }).click()
  await dialog(page).getByRole('button', { name: 'Thôi' }).click()
  await expect(page.getByRole('radio', { name: 'Cả đoạn' })).toBeChecked()
  expect((await saved(page))!.drafts[plant.id]!.passage).toBe('sam i am home')

  await tap(page, 'Làm lại từ đầu')
  await dialog(page).getByRole('button', { name: 'Thôi' }).click()
  await expect(button(page, 'Chép tiếp')).toBeVisible()

  await page.getByRole('radio', { name: 'Từng câu' }).click()
  await dialog(page).getByRole('button', { name: 'Xóa và làm lại' }).click()
  await expect(button(page, 'Bắt đầu chép')).toBeVisible()
  await expect(page.getByRole('radio', { name: 'Từng câu' })).toBeChecked()
  expect((await saved(page))!.drafts).toEqual({})
})

test('máy không đọc được: ẩn dòng ở trang chính, vào thẳng link thì báo', async ({ page }) => {
  await fakeSpeech(page, { missing: true })
  await page.goto('/english')
  await expect(page.getByRole('heading', { name: 'Học tiếng Anh' })).toBeVisible()
  await expect(page.getByRole('link', { name: /^Nghe chép/ })).toHaveCount(0)
  await openScene(page, plant)
  await expect(page.getByText('Máy này không đọc được tiếng Anh')).toBeVisible()
})

test('id cảnh lạ thì có lối về danh sách', async ({ page }) => {
  await fakeSpeech(page)
  await page.goto('/english/dictation/khong-co')
  await expect(page.getByText('Không tìm thấy cảnh này')).toBeVisible()
  await page.getByRole('link', { name: 'Về danh sách' }).click()
  await expect(page.getByRole('link', { name: new RegExp(plant.title) })).toBeVisible()
})

test('màn 390x844: nút "Chấm bài" nằm trọn trong màn hình', async ({ page }) => {
  await fakeSpeech(page)
  await page.setViewportSize({ width: 390, height: 844 })
  await startWhole(page)
  await passage(page).fill(en.join(' '))
  await expect(button(page, 'Chấm bài')).toBeInViewport({ ratio: 1 })
})

test('hai nhân vật đọc với hai cao độ khác nhau', async ({ page }) => {
  await fakeSpeech(page)
  await page.addInitScript(() => {
    const log: [string, number][] = []
    Object.assign(window, { __pitches: log })
    const synthesis = window.speechSynthesis
    const speak = synthesis.speak.bind(synthesis)
    synthesis.speak = (utterance) => {
      if (utterance.text.trim()) log.push([utterance.text, utterance.pitch])
      speak(utterance)
    }
  })
  await openScene(page, plant)
  await button(page, 'Nghe cả cảnh').click()

  const pitches = () => page.evaluate(() => (window as unknown as { __pitches: [string, number][] }).__pitches)
  await expect.poll(async () => (await pitches()).length, { timeout: 15_000 }).toBeGreaterThanOrEqual(2)
  const [first, second] = await pitches()
  const expected = { f: 1.15, m: 0.8 }
  expect(first).toEqual([en[0], expected[plant.lines[0]!.who]])
  expect(second).toEqual([en[1], expected[plant.lines[1]!.who]])
})

test('giảm chuyển động: chấm và sang câu vẫn chạy', async ({ page }) => {
  await fakeSpeech(page)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openScene(page, lostKeys)
  await page.getByRole('radio', { name: 'Từng câu' }).click()
  await tap(page, 'Bắt đầu chép')
  await tap(page, 'Không nghe ra')
  await expect(page.getByText(lostKeys.lines[0]!.en)).toBeVisible()
  await tap(page, 'Câu tiếp')
  await field(page, lostKeys, 1).fill(lostKeys.lines[1]!.en)
  await tap(page, 'Kiểm tra')
  await expect(button(page, 'Câu tiếp')).toBeVisible()
})

test('máy đọc không bao giờ báo xong thì vẫn tự sang câu sau', async ({ page }) => {
  const speech = await fakeSpeech(page, { silent: true })
  await openScene(page, plant)
  await button(page, 'Nghe cả cảnh').click()
  await expect(button(page, 'Dừng')).toBeVisible()
  await expect.poll(speech.spoken, { timeout: 15_000 }).toContain(en[1])
  await button(page, 'Dừng').click()
  await expect(button(page, 'Nghe tiếp')).toBeVisible()
})
