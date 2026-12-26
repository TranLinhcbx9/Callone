/** Nối phần đăng nhập, Drive và Docs với store trên máy và trình duyệt đang chạy. */
import { buildAuthUrl, hasAuthResponse, readAuthResponse } from '@/modules/journal/api/auth'
import { createDocs } from '@/modules/journal/api/docs'
import { createDrive } from '@/modules/journal/api/drive'
import type { Google } from '@/modules/journal/api/entries'
import { createGoogleRequest } from '@/modules/journal/api/http'
import { isJournalPath, journalPaths } from '@/modules/journal/paths'
import { journalStore } from '@/modules/journal/storage'
import { todayIsoDate } from '@/shared/lib/date'
import { env } from '@/shared/lib/env'
import { newId } from '@/shared/lib/id'

const request = createGoogleRequest({
  getToken: () => journalStore.getSession()?.token ?? null,
  onUnauthorized: () => journalStore.endSession(),
})

export const google: Google = { drive: createDrive(request), docs: createDocs(request) }

/** Rời app sang trang đăng nhập của Google. Không làm gì nếu chưa cấu hình Client ID. */
export function connectGoogle({ returnTo, saveDate }: { returnTo: string; saveDate: string | null }): void {
  const clientId = env.googleClientId
  if (!clientId) return
  const state = newId()
  journalStore.setAuthDenied(false)
  journalStore.saveAuthRequest({ state, returnTo, saveDate })
  window.location.assign(
    buildAuthUrl({
      clientId,
      redirectUri: new URL(journalPaths.today(), window.location.origin).href,
      state,
      loginHint: journalStore.getAccountEmail(),
    }),
  )
}

/**
 * Nhận kết quả Google gửi về trong địa chỉ trang, nếu có.
 * Trả trang cần chuyển tới, hoặc null nếu địa chỉ không chứa kết quả đăng nhập.
 */
export function completeGoogleRedirect(): string | null {
  const { hash, pathname, search } = window.location
  if (!hasAuthResponse(hash)) return null
  // Xóa token khỏi thanh địa chỉ và lịch sử trước mọi việc khác.
  window.history.replaceState(window.history.state, '', pathname + search)

  const response = readAuthResponse(hash, journalStore.takeAuthRequest(), Date.now())
  if (response.kind === 'ignored') return journalPaths.today()

  const { returnTo, saveDate } = response.request
  if (response.kind === 'denied') {
    journalStore.setAuthDenied(true)
  } else {
    journalStore.startSession(response.token, response.expiresAt)
    if (saveDate) journalStore.requestSave(saveDate)
  }
  // Trang để mở từ hôm trước, hoặc qua nửa đêm lúc đang đăng nhập: "/journal" giờ là ngày khác, phải về đúng ngày
  // đang viết thì mới thấy chữ và lưu được.
  if (saveDate && saveDate !== todayIsoDate()) return journalPaths.day(saveDate)
  return isJournalPath(returnTo) ? returnTo : journalPaths.today()
}
