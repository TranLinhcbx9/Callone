import type { Page, Route } from '@playwright/test'
import type { DocContent } from '@/modules/journal/api/docs'
import { createFakeGoogle } from '@/modules/journal/api/testing/fakeGoogle'

/**
 * Chặn mọi lời gọi tới Google và trả lời bằng Drive/Docs giả trong bộ nhớ (cùng mô hình với unit test).
 * Trang đăng nhập giả chuyển thẳng về app kèm token và đúng state, như khi người dùng đã đồng ý.
 */
const SCOPE = 'https://www.googleapis.com/auth/drive.file'
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PATCH',
}

/** Đúng dạng trả lời của documents.get. */
function toDocumentJson({ revisionId, paragraphs }: DocContent) {
  let endIndex = 1
  const content: unknown[] = [{ endIndex }]
  for (const paragraph of paragraphs) {
    endIndex += paragraph.text.length + paragraph.images + 1
    content.push({
      endIndex,
      paragraph: {
        elements: [
          { textRun: { content: `${paragraph.text}\n` } },
          ...Array.from({ length: paragraph.images }, () => ({ inlineObjectElement: {} })),
        ],
        paragraphStyle: { namedStyleType: paragraph.style },
        ...(paragraph.bullet && { bullet: {} }),
      },
    })
  }
  return { revisionId, body: { content } }
}

export async function mockGoogle(page: Page) {
  const google = createFakeGoogle()
  const faults = { dropAppendResponse: false, failAbout: false }
  /** Email Google trả về cho phiên đang dùng; đổi để giả lập đăng nhập tài khoản khác. */
  const account = { email: 'ban@gmail.com' }
  let appendGate: Promise<void> | null = null
  const revoked = new Set<string>()
  let issued = 0

  await page.route('https://accounts.google.com/o/oauth2/v2/auth*', async (route) => {
    const params = new URL(route.request().url()).searchParams
    const fragment = new URLSearchParams({
      access_token: `e2e-token-${++issued}`,
      token_type: 'Bearer',
      expires_in: '3599',
      state: params.get('state') ?? '',
      scope: SCOPE,
    })
    const target = `${params.get('redirect_uri')}#${fragment}`.replace(/&/g, '&amp;')
    await route.fulfill({ contentType: 'text/html', body: `<meta http-equiv="refresh" content="0;url=${target}">` })
  })

  async function answer(route: Route): Promise<unknown> {
    const request = route.request()
    const url = new URL(request.url())
    const body = request.postData() ? JSON.parse(request.postData()!) : undefined
    const id = url.pathname.split('/').at(-1)!

    if (url.hostname === 'docs.googleapis.com') {
      if (request.method() === 'GET') return toDocumentJson(await google.docs.read(id))
      const documentId = id.replace(':batchUpdate', '')
      await google.docs.append(documentId, body.requests, body.writeControl?.requiredRevisionId ?? null)
      return {}
    }
    if (url.pathname.endsWith('/about')) return { user: { emailAddress: account.email } }
    if (request.method() === 'GET') {
      // Không có q là đang hỏi một file theo id.
      if (!url.searchParams.has('q')) return google.drive.getFile(id)
      const properties = Object.fromEntries(
        [...url.searchParams.get('q')!.matchAll(/key='([^']*)' and value='([^']*)'/g)].map((match) => [match[1], match[2]]),
      )
      return { files: await google.drive.search(properties) }
    }
    if (request.method() === 'PATCH') {
      await google.drive.updateProperties(id, body.appProperties)
      return { id }
    }
    return body.mimeType.endsWith('folder')
      ? google.drive.createFolder(body.name, body.parents?.[0] ?? null, body.appProperties)
      : google.drive.createDocument(body.name, body.parents[0], body.appProperties)
  }

  async function handle(route: Route) {
    const request = route.request()
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: CORS })
    const reply = (status: number, body: unknown) =>
      route.fulfill({ status, headers: CORS, contentType: 'application/json', body: JSON.stringify(body) })
    if (revoked.has(request.headers()['authorization']?.replace('Bearer ', '') ?? '')) return reply(401, {})
    if (faults.failAbout && request.url().includes('/drive/v3/about')) return reply(500, {})
    if (appendGate && request.url().endsWith(':batchUpdate')) await appendGate
    const body = await answer(route)
    // Google đã nhận và ghi xong, nhưng phản hồi không về tới máy.
    if (faults.dropAppendResponse && request.url().endsWith(':batchUpdate')) {
      faults.dropAppendResponse = false
      return route.abort('internetdisconnected')
    }
    return body === null ? reply(404, {}) : reply(200, body)
  }

  await page.route('https://www.googleapis.com/**', handle)
  await page.route('https://docs.googleapis.com/**', handle)

  return {
    google,
    faults,
    account,
    /** Giữ mọi lệnh ghi lại cho tới khi gọi hàm trả về: để thử những gì xảy ra trong lúc đang lưu. */
    holdAppends() {
      let release = () => {}
      appendGate = new Promise<void>((resolve) => (release = resolve))
      return () => {
        appendGate = null
        release()
      }
    },
    /** Thu hồi mọi token đã cấp: lời gọi sau đó nhận 401 cho tới khi kết nối lại. */
    expireSessions() {
      for (let number = 1; number <= issued; number++) revoked.add(`e2e-token-${number}`)
    },
  }
}
