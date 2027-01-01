/**
 * Đường dẫn của module và đọc link chia sẻ do người dùng dán vào.
 * Mọi nơi dựng URL hay điều hướng đều đi qua đây. /l/<token> là link chia sẻ (sửa hoặc xem); trang của chủ
 * /m/<id danh sách> không chứa khóa, nên bấm nút Chia sẻ của trình duyệt không gửi nhầm quyền sửa.
 */

export const PLACES_BASE_PATH = '/places'

export const placesPaths = {
  home: (): string => PLACES_BASE_PATH,
  shared: (token: string): string => `${PLACES_BASE_PATH}/l/${encodeURIComponent(token)}`,
  sharedPlace: (token: string, placeId: string): string =>
    `${placesPaths.shared(token)}/p/${encodeURIComponent(placeId)}`,
  owner: (listId: string): string => `${PLACES_BASE_PATH}/m/${encodeURIComponent(listId)}`,
  ownerNew: (listId: string): string => `${placesPaths.owner(listId)}/new`,
  ownerPlace: (listId: string, placeId: string): string =>
    `${placesPaths.owner(listId)}/p/${encodeURIComponent(placeId)}`,
  ownerEdit: (listId: string, placeId: string): string => `${placesPaths.ownerPlace(listId, placeId)}/edit`,
  profile: (userId: string): string => `${PLACES_BASE_PATH}/u/${encodeURIComponent(userId)}`,
  profilePlace: (userId: string, placeId: string): string =>
    `${placesPaths.profile(userId)}/p/${encodeURIComponent(placeId)}`,
}

/** Link đầy đủ để gửi đi, có placeId thì mở thẳng quán đó. */
export function shareLink(origin: string, token: string, placeId?: string): string {
  const path = placeId ? placesPaths.sharedPlace(token, placeId) : placesPaths.shared(token)
  return `${origin.replace(/\/+$/, '')}${path}`
}

/** Token là 24 ký tự base64url (docs/contracts/places-api.md mục 1). */
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{24}$/

const UUID = '[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}'

/** Đoạn places/l/<token>[/p/<id quán>] ở bất kỳ đâu trong chuỗi. */
const SHARE_LINK_PATTERN = new RegExp(
  `(?:^|/)places/l/([A-Za-z0-9_-]{24})(?![A-Za-z0-9_-])(?:/p/(${UUID})(?![A-Za-z0-9-]))?`,
)

/**
 * Lấy token (và quán, nếu link trỏ tới một quán) từ thứ người dùng dán: link đầy đủ, đường dẫn, đoạn chat có chứa
 * link, hoặc đúng token trần. Không hợp lệ thì null.
 */
export function parseShareLink(input: string): { token: string; placeId: string | null } | null {
  const text = typeof input === 'string' ? input.trim() : ''
  if (TOKEN_PATTERN.test(text)) return { token: text, placeId: null }
  const [, token, placeId] = SHARE_LINK_PATTERN.exec(text) ?? []
  return token === undefined ? null : { token, placeId: placeId ?? null }
}
