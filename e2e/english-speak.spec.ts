import { expect, test, type Locator, type Page } from '@playwright/test'
import { findSituation, SITUATIONS } from '@/modules/english/content/situations'
import { todayIsoDate } from '@/shared/lib/date'
import { fakeSpeech, seedEnglish, watchProblems } from './support/english'

// Luyện nói qua giao diện thật, dưới đúng CSP và Permissions-Policy sẽ deploy. Không cần mạng hay Supabase.
// Micro giả cho cả file (launchOptions không đặt trong describe được). Phần lớn test còn thay getUserMedia bằng
// một dao động ký để điều khiển được lúc nào "nói", lúc nào im.
test.use({ launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] } })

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

const coffee = findSituation('coffee')!
const turns = coffee.turns.length
const lineOf = (turn: number) => coffee.turns[turn]!.partner!.en

/**
 * talk: im 0,6 giây, kêu 1,8 giây rồi im. silent: luồng câm. pending: chờ tới khi test gọi release().
 * real: micro giả của trình duyệt. unsupported: gỡ mediaDevices. Còn lại là tên lỗi getUserMedia sẽ ném.
 */
type MicMode = 'talk' | 'silent' | 'pending' | 'real' | 'unsupported' | 'NotAllowedError' | 'NotFoundError'

interface Mic {
  mode: MicMode
  calls: number
  tracks: MediaStreamTrack[]
  /** Câu máy bắt đầu đọc trong lúc còn track sống. Phải luôn rỗng. */
  liveAtSpeak: string[]
  recognizers: number
  worklets: string[]
  waiting: (() => void)[]
}
type MicWindow = Window & { __mic: Mic }

/** Gọi sau fakeSpeech và trước lần `goto` đầu tiên. */
async function fakeMic(page: Page, mode: MicMode = 'talk', options: { brokenWorklet?: boolean } = {}) {
  await page.addInitScript(
    ({ mode, brokenWorklet }) => {
      const mic: Mic = { mode, calls: 0, tracks: [], liveAtSpeak: [], recognizers: 0, worklets: [], waiting: [] }
      ;(window as unknown as MicWindow).__mic = mic

      // Bẫy: app không được đụng tới nhận giọng.
      class Trap {
        constructor() {
          mic.recognizers++
        }
      }
      Object.assign(window, { SpeechRecognition: Trap, webkitSpeechRecognition: Trap })

      const addModule = AudioWorklet.prototype.addModule
      AudioWorklet.prototype.addModule = function (this: AudioWorklet, url, init) {
        if (brokenWorklet) {
          mic.worklets.push('broken')
          return Promise.reject(new Error('worklet hỏng'))
        }
        return addModule.call(this, url, init).then(
          () => void mic.worklets.push(`ok ${String(url)}`),
          (error: unknown) => {
            mic.worklets.push(`failed ${String(url)}`)
            throw error
          },
        )
      }

      if (window.speechSynthesis) {
        const synthesis = window.speechSynthesis
        const speak = synthesis.speak.bind(synthesis)
        synthesis.speak = (utterance) => {
          if (utterance.text.trim() && mic.tracks.some((track) => track.readyState === 'live')) {
            mic.liveAtSpeak.push(utterance.text)
          }
          speak(utterance)
        }
      }

      if (mode === 'unsupported') {
        Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: undefined })
        return
      }

      const devices = navigator.mediaDevices
      const real = devices.getUserMedia.bind(devices)
      let context: AudioContext | null = null

      const synthetic = async (talking: boolean) => {
        context ??= new AudioContext()
        await context.resume()
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        const out = context.createMediaStreamDestination()
        const now = context.currentTime
        gain.gain.setValueAtTime(0, now)
        if (talking) {
          gain.gain.setValueAtTime(0.3, now + 0.6)
          gain.gain.setValueAtTime(0, now + 2.4)
        }
        oscillator.connect(gain).connect(out)
        oscillator.start()
        return out.stream
      }

      devices.getUserMedia = async (constraints) => {
        mic.calls++
        const wanted = mic.mode
        if (wanted === 'NotAllowedError' || wanted === 'NotFoundError') throw new DOMException('giả', wanted)
        if (wanted === 'pending') await new Promise<void>((release) => mic.waiting.push(release))
        const stream = wanted === 'real' ? await real(constraints) : await synthetic(wanted !== 'silent')
        mic.tracks.push(...stream.getTracks())
        return stream
      }
    },
    { mode, brokenWorklet: options.brokenWorklet ?? false },
  )

  const read = <T>(pick: (mic: Mic) => T) => async () => {
    const handle = await page.evaluateHandle(() => (window as unknown as MicWindow).__mic)
    return (await handle.evaluate(pick as (mic: Mic) => unknown)) as T
  }
  return {
    set: (next: MicMode) => page.evaluate((value) => void ((window as unknown as MicWindow).__mic.mode = value), next),
    release: () =>
      page.evaluate(() => (window as unknown as MicWindow).__mic.waiting.splice(0).forEach((release) => release())),
    calls: read((mic) => mic.calls),
    waiting: read((mic) => mic.waiting.length),
    tracks: read((mic) => mic.tracks.length),
    live: read((mic) => mic.tracks.filter((track) => track.readyState === 'live').length),
    liveAtSpeak: read((mic) => mic.liveAtSpeak),
    recognizers: read((mic) => mic.recognizers),
    worklets: read((mic) => mic.worklets),
  }
}

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })
const link = (page: Page, name: string) => page.getByRole('link', { name, exact: true })
const speakers = (page: Page) => page.getByRole('button', { name: /^Nghe/ })
const chat = (page: Page) => page.getByRole('group', { name: 'Cuộc nói chuyện' })
const footer = (page: Page) => page.getByRole('group', { name: 'Khu trả lời' })
const reviewTitle = (page: Page) => page.getByRole('heading', { name: 'Xong cuộc nói chuyện' })
const turnItem = (page: Page, turn: number) => page.getByRole('listitem', { name: `Lượt ${turn + 1}`, exact: true })
const step = (page: Page, turn: number) => page.locator('header').getByText(`${turn + 1}/${turns}`, { exact: true })

const stored = (page: Page, key: string) =>
  page.evaluate((name) => JSON.parse(localStorage.getItem(`callone:english:${name}`) ?? 'null') as unknown, key)

async function tap(page: Page, target: Locator) {
  await expect(target).toBeVisible()
  await page.waitForTimeout(PAUSE)
  await target.click()
}

const seedStyle = (page: Page, stepwise: boolean) =>
  seedEnglish(page, { speak: { done: {}, again: [], stepwise, autoEnd: true } })

async function start(page: Page) {
  await page.goto('/english/speak/coffee')
  await tap(page, button(page, 'Bắt đầu nói chuyện'))
}

/** Đợi app nghe thấy tiếng rồi mới bấm "Xong" ("Ghi lại từ đầu" chỉ hiện khi đã có tiếng nói). */
async function say(page: Page) {
  await expect(button(page, 'Ghi lại từ đầu')).toBeVisible()
  await tap(page, button(page, 'Xong'))
}

/** Chỉ bỏ qua khi đã đang ghi: bấm đúng lúc micro vừa mở thì app coi là bấm đúp và không nhận. */
async function skip(page: Page) {
  await expect(button(page, 'Xong')).toBeVisible()
  await tap(page, button(page, 'Bỏ qua lượt'))
}

async function sayNoMic(page: Page, from = 0) {
  for (let turn = from; turn < turns; turn++) {
    await expect(step(page, turn)).toBeVisible()
    await tap(page, button(page, 'Mình nói xong'))
  }
}

test('quyền micro mở cho chính app dưới header thật', async ({ page }) => {
  await page.goto('/english/speak')
  const allowed = await page.evaluate(() =>
    (document as Document & { featurePolicy: { allowsFeature(name: string): boolean } }).featurePolicy.allowsFeature(
      'microphone',
    ),
  )
  expect(allowed).toBe(true)
})

test('thu bằng micro giả của trình duyệt: có bản ghi, phát lại được', async ({ page }) => {
  await fakeSpeech(page)
  const mic = await fakeMic(page, 'real')
  await seedStyle(page, true)
  await start(page)

  await expect(button(page, 'Xong')).toBeVisible()
  // Tiếng giả kêu theo nhịp: chờ qua vài nhịp rồi bấm "Xong".
  await page.waitForTimeout(1500)
  await button(page, 'Xong').click()

  await tap(page, button(page, 'Nghe giọng bạn'))
  await expect(button(page, 'Dừng phát')).toBeVisible()
  await expect(button(page, 'Nghe giọng bạn')).toBeVisible({ timeout: 15_000 })
  expect(await mic.live()).toBe(0)
})

test('từ trang chính nói trọn bài không chạm nút giữa các lượt, nghe lại, tải lại vẫn thấy đã xong', async ({ page }) => {
  test.setTimeout(90_000)
  const speech = await fakeSpeech(page)
  const mic = await fakeMic(page)
  await page.goto('/english')
  await page.getByRole('link', { name: /Luyện nói/ }).click()
  await page.getByRole('link').filter({ has: page.getByText(coffee.title, { exact: true }) }).click()
  await tap(page, button(page, 'Bắt đầu nói chuyện'))

  // Kiểu liền mạch: câu mẫu hiện dưới lượt đã xong trong lúc máy đi tiếp.
  await expect(chat(page).getByText(coffee.turns[0]!.reply.en, { exact: true })).toBeVisible({ timeout: 20_000 })
  await expect(chat(page).getByText('Cũng được:').first()).toBeVisible()

  await expect(reviewTitle(page)).toBeVisible({ timeout: 70_000 })
  await expect(button(page, 'Nghe giọng bạn')).toHaveCount(turns)
  // Một lần xin quyền rồi mỗi lượt một lần mở, mọi track đã tắt, không câu nào đọc khi micro còn mở.
  expect(await mic.calls()).toBe(turns + 1)
  expect(await mic.live()).toBe(0)
  expect(await mic.liveAtSpeak()).toEqual([])
  // Đường thu chính chạy được dưới CSP: module worklet là file .js thật của bản build.
  expect(await mic.worklets()).toEqual([expect.stringMatching(/^ok .*\/assets\/[^?]*\.js$/)])
  const spoken = await speech.spoken()
  for (let turn = 0; turn < turns; turn++) expect(spoken).toContain(lineOf(turn))
  expect(spoken).toContain(coffee.closing!.en)

  await tap(page, page.getByRole('button', { name: /^Nghe lại cả cuộc/ }))
  await tap(page, button(page, 'Dừng'))
  await expect(page.getByRole('button', { name: /^Nghe lại cả cuộc/ })).toBeVisible()
  await turnItem(page, 2).getByRole('button', { name: 'Nghe giọng bạn' }).click()
  await expect(turnItem(page, 2).getByRole('button', { name: 'Dừng phát' })).toBeVisible()

  expect(await stored(page, 'speak')).toMatchObject({ done: { coffee: todayIsoDate() } })
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  for (const key of ['progress', 'talk', 'phrases']) expect(await stored(page, key)).toBeNull()
  expect(await mic.recognizers()).toBe(0)

  await page.goto('/english/speak')
  await page.reload()
  await expect(
    page.getByRole('link').filter({ has: page.getByText(coffee.title, { exact: true }) }),
  ).toContainText('Đã xong')
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
})

test('lượt của người học không có nút loa; "Nghe lại câu của máy" tắt micro rồi mở lại lượt đó', async ({ page }) => {
  const speech = await fakeSpeech(page)
  const mic = await fakeMic(page)
  await start(page)

  await expect(button(page, 'Xong')).toBeVisible()
  await expect(speakers(page)).toHaveText(['Nghe lại câu của máy'])
  expect(await mic.live()).toBe(1)

  await tap(page, button(page, 'Nghe lại câu của máy'))
  await expect.poll(async () => (await speech.spoken()).filter((text) => text === lineOf(0)).length).toBe(2)
  await expect(button(page, 'Xong')).toBeVisible()
  await expect(step(page, 0)).toBeVisible()
  expect(await mic.calls()).toBe(3)
  expect(await mic.live()).toBe(1)
  expect(await mic.liveAtSpeak()).toEqual([])

  // Đang mở micro cũng không có nút phát nào.
  await mic.set('pending')
  await tap(page, button(page, 'Bỏ qua lượt'))
  await expect(page.getByText('Đang mở micro…')).toBeVisible()
  await expect(speakers(page)).toHaveCount(0)

  await tap(page, link(page, 'Đóng'))
  await mic.release()
  await expect.poll(() => mic.tracks()).toBe(4)
  await expect.poll(() => mic.live()).toBe(0)
})

test('rời bài khi đang ghi thì micro tắt', async ({ page }) => {
  await fakeSpeech(page)
  const mic = await fakeMic(page)
  await start(page)
  await expect(button(page, 'Xong')).toBeVisible()
  await tap(page, link(page, 'Đóng'))
  await expect.poll(() => mic.live()).toBe(0)
})

test('rời bài khi hộp xin quyền còn đang chờ: luồng về sau cũng bị tắt, không đọc gì', async ({ page }) => {
  const speech = await fakeSpeech(page)
  const mic = await fakeMic(page, 'pending')
  await start(page)
  await expect(page.getByText('Đang chờ bạn cho phép micro')).toBeVisible()
  await expect.poll(() => mic.waiting()).toBe(1)

  await tap(page, link(page, 'Đóng'))
  await mic.release()
  await expect.poll(() => mic.tracks()).toBe(1)
  await expect.poll(() => mic.live()).toBe(0)
  expect(await speech.spoken()).toEqual([])
})

test('AudioWorklet hỏng thì vẫn ghi được bằng đường dự phòng', async ({ page }) => {
  await fakeSpeech(page)
  const mic = await fakeMic(page, 'talk', { brokenWorklet: true })
  await seedStyle(page, true)
  await start(page)
  await say(page)
  await expect(button(page, 'Nghe giọng bạn')).toBeVisible()
  expect(await mic.worklets()).toContain('broken')
  expect(await mic.live()).toBe(0)
})

for (const { mode, message } of [
  { mode: 'NotAllowedError', message: /^Micro đang bị chặn/ },
  { mode: 'NotFoundError', message: /^Không tìm thấy micro/ },
  { mode: 'unsupported', message: /^Trình duyệt này không ghi âm được/ },
] as const) {
  test(`micro ${mode}: có lời giải thích và vẫn đi hết bài không ghi âm`, async ({ page }) => {
    await fakeSpeech(page)
    await fakeMic(page, mode)
    await start(page)
    await expect(page.getByText(message)).toBeVisible()
    await expect(button(page, 'Thử lại')).toBeVisible()

    await tap(page, button(page, 'Luyện không ghi âm'))
    await sayNoMic(page)
    await expect(reviewTitle(page)).toBeVisible()
    await expect(page.getByText('Câu mẫu', { exact: true })).toHaveCount(turns)
    await expect(button(page, 'Ghi lại')).toHaveCount(0)
    expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  })
}

test('cho phép rồi bấm "Thử lại" thì vào bài', async ({ page }) => {
  await fakeSpeech(page)
  const mic = await fakeMic(page, 'NotAllowedError')
  await start(page)
  await expect(button(page, 'Thử lại')).toBeVisible()
  await mic.set('talk')
  await tap(page, button(page, 'Thử lại'))
  await expect(button(page, 'Xong')).toBeVisible()
  await expect(step(page, 0)).toBeVisible()
})

test('không nói gì thì được nhắc, rồi báo chưa thu được tiếng', async ({ page }) => {
  test.setTimeout(60_000)
  await fakeSpeech(page)
  const mic = await fakeMic(page, 'silent')
  await start(page)
  await expect(page.getByText('Bạn cứ nói, máy đang ghi')).toBeVisible({ timeout: 10_000 })
  await expect(page.getByText('Mình chưa thu được tiếng bạn.')).toBeVisible({ timeout: 15_000 })
  expect(await mic.live()).toBe(0)
  await tap(page, button(page, 'Bỏ qua lượt'))
  await expect(step(page, 1)).toBeVisible()
})

test('ẩn trang giữa lượt thì tạm dừng và tắt micro, "Tiếp tục" chạy lại đúng lượt', async ({ page }) => {
  const speech = await fakeSpeech(page)
  const mic = await fakeMic(page)
  await start(page)
  await expect(button(page, 'Xong')).toBeVisible()

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'hidden' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect(page.getByText('Đã tạm dừng')).toBeVisible()
  expect(await mic.live()).toBe(0)

  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await tap(page, button(page, 'Tiếp tục'))
  await expect(button(page, 'Xong')).toBeVisible()
  await expect(step(page, 0)).toBeVisible()
  expect((await speech.spoken()).filter((text) => text === lineOf(0))).toHaveLength(2)
})

test('máy đọc không bao giờ báo xong: vẫn chạy, và "Nói lại câu vừa rồi" quay về lượt trước', async ({ page }) => {
  test.setTimeout(60_000)
  await fakeSpeech(page, { silent: true })
  const mic = await fakeMic(page)
  await start(page)
  // Không bấm gì: hết giờ dự phòng thì micro tự mở.
  await expect(button(page, 'Xong')).toBeVisible({ timeout: 15_000 })
  await say(page)

  await expect(step(page, 1)).toBeVisible()
  await tap(page, button(page, 'Nói lại câu vừa rồi'))
  await expect(step(page, 0)).toBeVisible()
  await say(page)
  await expect(step(page, 1)).toBeVisible()
  await tap(page, button(page, 'Tới lượt tôi luôn'))
  await expect(button(page, 'Xong')).toBeVisible()
  expect(await mic.liveAtSpeak()).toEqual([])
})

test('máy không có giọng đọc: tự bấm tới lượt, không có nút loa, vẫn ghi âm được', async ({ page }) => {
  await fakeSpeech(page, { missing: true })
  await fakeMic(page)
  await start(page)
  await expect(chat(page).getByText(lineOf(0), { exact: true })).toBeVisible()
  await expect(speakers(page)).toHaveCount(0)
  await tap(page, button(page, 'Tới lượt tôi'))
  await say(page)

  for (let turn = 1; turn < turns; turn++) {
    await expect(step(page, turn)).toBeVisible()
    await tap(page, button(page, 'Tới lượt tôi'))
    await skip(page)
  }
  await tap(page, button(page, 'Xem lại'))
  await expect(reviewTitle(page)).toBeVisible()
  await expect(turnItem(page, 0).getByRole('button', { name: 'Nghe giọng bạn' })).toBeVisible()
  await expect(page.getByRole('button', { name: /^Nghe câu/ })).toHaveCount(0)
})

test('bỏ qua quá nửa thì chưa tính xong; ghi lại từng lượt ở màn nghe lại đến khi đủ thì tính', async ({ page }) => {
  test.setTimeout(60_000)
  await fakeSpeech(page)
  const mic = await fakeMic(page)
  await start(page)
  await say(page)
  for (let turn = 1; turn < turns; turn++) {
    await expect(step(page, turn)).toBeVisible()
    await skip(page)
  }
  await expect(reviewTitle(page)).toBeVisible()
  expect(await stored(page, 'days')).toBeNull()

  const retake = async (turn: number) => {
    await tap(page, turnItem(page, turn).getByRole('button', { name: 'Ghi lại', exact: true }))
    await expect(page.getByText(`Ghi lại lượt ${turn + 1}`)).toBeVisible()
    await expect(button(page, 'Về màn nghe lại')).toBeVisible()
    await expect(speakers(page)).toHaveCount(0)
    await say(page)
    await expect(turnItem(page, turn).getByRole('button', { name: 'Nghe giọng bạn' })).toBeVisible()
  }

  // Năm lượt bỏ qua: ghi lại hai lượt thì còn ba, đúng một nửa.
  await retake(1)
  expect(await stored(page, 'days')).toBeNull()
  await retake(2)
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  expect(await stored(page, 'speak')).toMatchObject({ done: { coffee: todayIsoDate() } })
  await expect(turnItem(page, 0).getByRole('button', { name: 'Nghe giọng bạn' })).toBeVisible()
  expect(await mic.live()).toBe(0)

  const good = turnItem(page, 1).getByRole('button', { name: 'Đúng ý', exact: true })
  await expect(good).toHaveAttribute('aria-pressed', 'false')
  await good.click()
  await expect(good).toHaveAttribute('aria-pressed', 'true')

  await tap(page, button(page, 'Nói lại từ đầu'))
  await expect(button(page, 'Bắt đầu nói chuyện')).toBeVisible()
})

test('dừng từng lượt: xem cách nói, gõ để so ý, tự chấm rồi mới đi tiếp', async ({ page }) => {
  await fakeSpeech(page)
  const mic = await fakeMic(page)
  await page.goto('/english/speak/coffee')
  await page.getByRole('radio', { name: 'Dừng từng lượt' }).click()
  await tap(page, button(page, 'Bắt đầu nói chuyện'))
  await say(page)

  await expect(button(page, 'Nghe giọng bạn')).toBeVisible()
  await expect(page.getByText(coffee.turns[0]!.reply.en, { exact: true })).toBeVisible()
  expect(await page.getByRole('button', { name: 'Nghe câu này' }).count()).toBeGreaterThanOrEqual(4)
  expect(await mic.live()).toBe(0)

  await button(page, 'Gõ câu bạn vừa nói để so ý').click()
  const input = page.getByRole('textbox', { name: 'Câu bạn vừa nói' })
  const check = async (sentence: string) => {
    await input.fill(sentence)
    await button(page, 'So ý').click()
  }
  const disclaimer = page.getByText('Máy so với các ý soạn sẵn, không thật sự hiểu và không chấm phát âm hay ngữ pháp.')

  await check("Um, I'd like a cold coffee please")
  await expect(page.getByText('Đúng ý rồi')).toBeVisible()
  await expect(disclaimer).toBeVisible()

  await check('can I have a hot coffee')
  await expect(page.getByText(/^Có vẻ lệch ý: /)).toBeVisible()

  await check('coffee please')
  await expect(page.getByText('Máy không chắc. Bạn so với mấy cách nói này rồi tự quyết nhé.')).toBeVisible()
  await expect(page.getByText(/(^|\s)(sai|lệch)(\s|[.,:]|$)/i)).toHaveCount(0)
  await expect(disclaimer).toBeVisible()
  // Không lưu chữ đã gõ hay kết quả.
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('coffee please')

  await expect(step(page, 0)).toBeVisible()
  await tap(page, button(page, 'Đúng ý'))
  await expect(step(page, 1)).toBeVisible()
  await say(page)
  await tap(page, button(page, 'Nói lại'))
  await say(page)
  await tap(page, button(page, 'Chưa đúng ý'))
  await expect(step(page, 2)).toBeVisible()
})

test('từng câu: ghi, nghe hai giọng, tự chấm đủ 5 câu rồi luyện lại câu đã đánh dấu', async ({ page }) => {
  test.setTimeout(60_000)
  const speech = await fakeSpeech(page)
  const mic = await fakeMic(page)
  await page.goto('/english/speak/coffee')
  await tap(page, link(page, 'Từng câu'))
  await expect(page).toHaveURL(/\/english\/speak\/coffee\/lines$/)
  const count = coffee.phrases.length

  const record = async () => {
    await tap(page, button(page, 'Bấm để ghi âm'))
    await expect(button(page, 'Xong')).toBeVisible()
    await expect(speakers(page)).toHaveCount(0)
    // Tiếng giả bắt đầu sau 0,6 giây.
    await page.waitForTimeout(1200)
    await button(page, 'Xong').click()
    await expect(button(page, 'Ổn rồi')).toBeVisible()
  }

  for (let index = 0; index < count; index++) {
    await expect(page.locator('header').getByText(`${index + 1}/${count}`, { exact: true })).toBeVisible()
    await record()
    expect(await mic.live()).toBe(0)
    if (index === 0) {
      const times = async () => (await speech.spoken()).filter((text) => text === coffee.phrases[0]!.en).length
      const before = await times()
      await tap(page, button(page, 'Nghe liền hai giọng'))
      await expect.poll(times).toBe(before + 1)
      await button(page, 'Nghe giọng bạn').click()
      await expect(button(page, 'Dừng phát')).toBeVisible()
    }
    await tap(page, button(page, index === 1 ? 'Cần luyện thêm' : 'Ổn rồi'))
  }

  await expect(page.getByRole('heading', { name: `Xong ${count} câu` })).toBeVisible()
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  expect(await stored(page, 'speak')).toMatchObject({ again: [coffee.phrases[1]!.id] })

  await tap(page, button(page, 'Luyện lại các câu này'))
  await expect(page.locator('header').getByText('1/1', { exact: true })).toBeVisible()
  await record()
  await tap(page, button(page, 'Ổn rồi'))
  await expect(page.getByRole('heading', { name: 'Xong 1 câu' })).toBeVisible()
  expect(await stored(page, 'speak')).toMatchObject({ again: [] })
  expect(await stored(page, 'days')).toEqual([todayIsoDate()])
  expect(await mic.liveAtSpeak()).toEqual([])
  expect(await mic.recognizers()).toBe(0)

  await tap(page, link(page, 'Về bài nói chuyện'))
  await expect(page).toHaveURL(/\/english\/speak\/coffee$/)
})

test('giảm chuyển động ở màn 390x844: khu chân lượt ghi nằm trọn, lượt tự kết thúc', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await fakeSpeech(page)
  await fakeMic(page)
  await start(page)

  await expect(button(page, 'Ghi lại từ đầu')).toBeVisible()
  const controls = footer(page).getByRole('button')
  await expect(controls).toHaveCount(6)
  for (const control of await controls.all()) await expect(control).toBeInViewport({ ratio: 1 })
  await expect(page.getByText(/^Đang ghi 0:0\d$/)).toBeVisible()

  await expect(step(page, 1)).toBeVisible({ timeout: 15_000 })
})

test('id lạ: trang trống có đường về', async ({ page }) => {
  await page.goto('/english/speak/khong-co-bai-nay')
  await expect(page.getByText('Không tìm thấy bài này')).toBeVisible()
  await link(page, 'Về danh sách').click()
  await expect(page).toHaveURL(/\/english\/speak$/)
  await expect(page.getByRole('link').filter({ has: page.getByText(SITUATIONS[0]!.title, { exact: true }) })).toBeVisible()
})

test.describe('mất mạng', () => {
  test.use({ serviceWorkers: 'allow' })
  test.skip(({ isMobile }) => isMobile, 'Service worker không phụ thuộc cỡ màn hình, chỉ chạy ở desktop')

  test('tải lại dưới service worker, ngắt mạng, mở bài và ghi được', async ({ page, context }) => {
    test.setTimeout(60_000)
    await fakeSpeech(page)
    const mic = await fakeMic(page)
    await seedStyle(page, true)
    await expect
      .poll(
        () =>
          page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.active?.state ?? null),
        { timeout: 30_000 },
      )
      .toBe('activated')
    await page.reload()
    await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true)

    await context.setOffline(true)
    await start(page)
    await say(page)
    await expect(button(page, 'Nghe giọng bạn')).toBeVisible()
    expect(await mic.live()).toBe(0)
  })
})

test('nghe ra chữ: tắt sẵn, đồng ý rồi mới chạy; nói khác câu mẫu mà đúng ý thì được báo đúng', async ({ page, isMobile }) => {
  await fakeSpeech(page)
  await fakeMic(page)
  await page.addInitScript(() => {
    const state = { started: 0 }
    class Recognizer {
      onresult: ((event: unknown) => void) | null = null
      onend: (() => void) | null = null
      start() {
        state.started++
        window.setTimeout(() => this.onresult?.({ results: [[{ transcript: 'could I get an iced coffee' }]] }), 100)
      }
      stop() {
        window.setTimeout(() => this.onend?.(), 50)
      }
      abort() {
        this.onend?.()
      }
    }
    Object.assign(window, { SpeechRecognition: Recognizer, webkitSpeechRecognition: Recognizer, __hearing: state })
  })
  const started = () => page.evaluate(() => (window as unknown as { __hearing: { started: number } }).__hearing.started)

  await page.goto('/english/speak/coffee')
  const toggle = page.getByRole('checkbox', { name: 'Máy nghe ra chữ để so ý' })
  await expect(toggle).not.toBeChecked()
  await toggle.click()
  // Mới bấm thì chỉ hiện lời giải thích, chưa bật.
  await expect(page.getByText(/có thể gửi giọng nói của bạn/)).toBeVisible()
  await expect(toggle).not.toBeChecked()
  await button(page, 'Đồng ý, bật').click()
  await expect(toggle).toBeChecked()
  expect(await started()).toBe(0)

  // Android không vừa ghi âm vừa nghe chữ được, nên thử ở chế độ không ghi âm.
  await tap(page, button(page, isMobile ? 'Không ghi âm' : 'Bắt đầu nói chuyện'))
  if (isMobile) await tap(page, button(page, 'Mình nói xong'))
  await expect(chat(page).getByText('could I get an iced coffee')).toBeVisible({ timeout: 15_000 })
  await expect(chat(page).getByText('Đúng ý', { exact: true })).toBeVisible()
  expect(await started()).toBeGreaterThan(0)
})
