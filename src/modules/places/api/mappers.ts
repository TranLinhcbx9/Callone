/**
 * Đổi JSON server trả về (snake_case) sang model camelCase của domain/types.ts, và đổi PlaceInput thành p_data.
 * Đây là chỗ duy nhất biết hình dạng JSON trên dây. JSON được kiểm tra trước khi đổi, để nếu SQL và client lệch nhau
 * thì lỗi hiện rõ ở đây chứ không vỡ lung tung trong giao diện.
 */
import {
  SNAPSHOT_VERSION,
  TOKEN_PATTERN,
  type ListSummaryDto,
  type OwnerPlaceDto,
  type PlaceDataDto,
  type SnapshotDto,
  type MyListsDto,
  type ProfileDto,
  type PublicProfileDto,
  type PublicProfilesDto,
  type ViewerPlaceDto,
} from '@/modules/places/api/contract'
import { MEAL_TIMES, PRICE_BANDS } from '@/modules/places/domain/form'
import type {
  ListSummary,
  MyList,
  Place,
  PlaceInput,
  PlaceList,
  Profile,
  PublicProfile,
  PublicProfileSummary,
} from '@/modules/places/domain/types'
import { AppError } from '@/shared/lib/errors'

type Dict = Record<string, unknown>

const ROLES: readonly string[] = ['edit', 'view']
const STATUSES: readonly string[] = ['eaten', 'want']
const PRICE_VALUES: readonly string[] = PRICE_BANDS.map((band) => band.value)
const MEAL_VALUES: readonly string[] = MEAL_TIMES.map((meal) => meal.value)

function isDict(value: unknown): value is Dict {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

/** Thông điệp chỉ nêu đường dẫn tới chỗ sai, không kèm giá trị: snapshot có thể chứa token xem. */
function malformed(path: string, expected: string): never {
  throw new AppError({
    kind: 'unknown',
    code: 'UNKNOWN',
    message: `Dữ liệu từ server sai định dạng: ${path} phải là ${expected}`,
    detail: { path },
  })
}

function readString(source: Dict, key: string, path: string): string {
  const value = source[key]
  return typeof value === 'string' ? value : malformed(`${path}.${key}`, 'chuỗi')
}

function readNullableString(source: Dict, key: string, path: string): string | null {
  const value = source[key]
  return value === null || typeof value === 'string' ? value : malformed(`${path}.${key}`, 'chuỗi hoặc null')
}

function readBoolean(source: Dict, key: string, path: string): boolean {
  const value = source[key]
  return typeof value === 'boolean' ? value : malformed(`${path}.${key}`, 'true hoặc false')
}

/** Số nguyên từ min trở lên: phiên bản, số quán. */
function readCount(source: Dict, key: string, path: string, min: number): number {
  const value = source[key]
  return typeof value === 'number' && Number.isInteger(value) && value >= min
    ? value
    : malformed(`${path}.${key}`, `số nguyên từ ${min}`)
}

function readNullableNumber(source: Dict, key: string, path: string): number | null {
  const value = source[key]
  return value === null || (typeof value === 'number' && Number.isFinite(value))
    ? value
    : malformed(`${path}.${key}`, 'số hoặc null')
}

function readOneOf(source: Dict, key: string, path: string, allowed: readonly string[]): string {
  const value = source[key]
  return typeof value === 'string' && allowed.includes(value)
    ? value
    : malformed(`${path}.${key}`, allowed.join(' | '))
}

/** Mảng chuỗi, nếu có allowed thì mỗi phần tử phải thuộc allowed. */
function checkStrings(source: Dict, key: string, path: string, allowed?: readonly string[]): void {
  const value = source[key]
  const valid =
    Array.isArray(value) && value.every((item) => typeof item === 'string' && (!allowed || allowed.includes(item)))
  if (!valid) malformed(`${path}.${key}`, 'mảng chuỗi hợp lệ')
}

function checkPlace(raw: Dict, path: string, owner: boolean): void {
  for (const key of ['id', 'name', 'city']) readString(raw, key, path)
  for (const key of ['dish', 'address', 'maps_url', 'visited_month', 'note']) readNullableString(raw, key, path)
  if (raw.rating !== null && ![1, 2, 3, 4, 5].includes(raw.rating as number)) malformed(`${path}.rating`, '1 tới 5')
  if (raw.price_band !== null) readOneOf(raw, 'price_band', path, PRICE_VALUES)
  checkStrings(raw, 'meal_times', path, MEAL_VALUES)
  checkStrings(raw, 'tags', path)
  const lat = readNullableNumber(raw, 'lat', path)
  const lng = readNullableNumber(raw, 'lng', path)
  if ((lat === null) !== (lng === null)) malformed(`${path}.lng`, 'cùng có hoặc cùng null với lat')
  readBoolean(raw, 'map_card_ok', path)
  if (!owner) return
  readCount(raw, 'version', path, 1)
  readOneOf(raw, 'status', path, STATUSES)
  readBoolean(raw, 'hidden', path)
  for (const key of ['created_at', 'updated_at']) readString(raw, key, path)
}

/** Phiên bản khác nghĩa là server mới hơn app đang chạy: báo lỗi 'outdated' để giao diện bảo người dùng tải lại trang. */
function assertSupportedVersion(version: unknown): void {
  if (typeof version !== 'number') return malformed('snapshot.v', 'số')
  if (version !== SNAPSHOT_VERSION) {
    throw new AppError({
      kind: 'outdated',
      code: 'OUTDATED',
      message: `Snapshot phiên bản ${version} chưa được hỗ trợ, app chỉ đọc được phiên bản ${SNAPSHOT_VERSION}`,
      detail: { version },
    })
  }
}

/** Kiểm tra JSON là snapshot phiên bản 1 đúng hình dạng hợp đồng (người sửa hoặc người xem). Ném AppError nếu không. */
export function parseSnapshot(raw: unknown): SnapshotDto {
  if (!isDict(raw)) return malformed('snapshot', 'object')
  assertSupportedVersion(raw.v)
  const owner = readOneOf(raw, 'role', 'snapshot', ROLES) === 'edit'

  const list = raw.list
  if (!isDict(list)) return malformed('snapshot.list', 'object')
  for (const key of ['id', 'title']) readString(list, key, 'snapshot.list')
  if (owner) {
    const viewToken = readNullableString(list, 'view_token', 'snapshot.list')
    if (viewToken !== null && !TOKEN_PATTERN.test(viewToken)) {
      malformed('snapshot.list.view_token', 'token 24 ký tự base64url')
    }
    readCount(list, 'view_version', 'snapshot.list', 1)
    readString(list, 'updated_at', 'snapshot.list')
  }

  const places = raw.places
  if (!Array.isArray(places)) return malformed('snapshot.places', 'mảng')
  places.forEach((place, index) => {
    const path = `snapshot.places[${index}]`
    if (!isDict(place)) return malformed(path, 'object')
    checkPlace(place, path, owner)
  })
  return raw as unknown as SnapshotDto
}

/**
 * Quán như người xem thấy. Người xem chỉ nhận quán đã ăn và không ẩn nên status và hidden suy ra được;
 * không có phiên bản và thời điểm. Chép từng khóa để khóa thừa (nếu có) không lọt vào model.
 */
function toViewerPlace(dto: ViewerPlaceDto): Place {
  return {
    id: dto.id,
    name: dto.name,
    city: dto.city,
    status: 'eaten',
    rating: dto.rating,
    dish: dto.dish,
    priceBand: dto.price_band,
    mealTimes: [...dto.meal_times],
    tags: [...dto.tags],
    address: dto.address,
    mapsUrl: dto.maps_url,
    lat: dto.lat,
    lng: dto.lng,
    visitedMonth: dto.visited_month,
    note: dto.note,
    hidden: false,
    mapCardOk: dto.map_card_ok,
    version: null,
    updatedAt: null,
  }
}

function toOwnerPlace(dto: OwnerPlaceDto): Place {
  return {
    ...toViewerPlace(dto),
    status: dto.status,
    hidden: dto.hidden,
    version: dto.version,
    updatedAt: dto.updated_at,
  }
}

/** Snapshot DTO thành PlaceList, giữ nguyên thứ tự quán server trả. Dữ liệu từ server nên đi qua parseSnapshot trước. */
export function toPlaceList(snapshot: SnapshotDto): PlaceList {
  assertSupportedVersion(snapshot.v)
  const { id, title } = snapshot.list
  if (snapshot.role === 'view') {
    return { role: 'view', id, title, viewToken: null, viewVersion: null, places: snapshot.places.map(toViewerPlace) }
  }
  return {
    role: 'edit',
    id,
    title,
    viewToken: snapshot.list.view_token,
    viewVersion: snapshot.list.view_version,
    places: snapshot.places.map(toOwnerPlace),
  }
}

export function parsePlaceList(raw: unknown): PlaceList {
  return toPlaceList(parseSnapshot(raw))
}

/** Kết quả pl_get_lists: giữ nguyên thứ tự server (theo thứ tự token gửi lên). */
export function parseListSummaries(raw: unknown): ListSummary[] {
  if (!Array.isArray(raw)) return malformed('summaries', 'mảng')
  return raw.map((item, index) => {
    const path = `summaries[${index}]`
    if (!isDict(item)) return malformed(path, 'object')
    for (const key of ['token', 'id', 'title']) readString(item, key, path)
    readOneOf(item, 'role', path, ROLES)
    readCount(item, 'place_count', path, 0)
    const dto = item as unknown as ListSummaryDto
    return { token: dto.token, id: dto.id, role: dto.role, title: dto.title, placeCount: dto.place_count }
  })
}

/** Object bọc ngoài của các hàm tài khoản: đúng phiên bản. */
function readEnvelope(raw: unknown, path: string): Dict {
  if (!isDict(raw)) return malformed(path, 'object')
  assertSupportedVersion(raw.v)
  return raw
}

function readItems(source: Dict, key: string, path: string): [Dict, string][] {
  const value = source[key]
  if (!Array.isArray(value)) return malformed(`${path}.${key}`, 'mảng')
  return value.map((item, index) => {
    const itemPath = `${path}.${key}[${index}]`
    return isDict(item) ? [item, itemPath] : malformed(itemPath, 'object')
  })
}

function checkPerson(raw: Dict, path: string): void {
  for (const key of ['user_id', 'name']) readString(raw, key, path)
  readNullableString(raw, 'avatar_url', path)
}

export function parseProfile(raw: unknown): Profile {
  const source = readEnvelope(raw, 'profile')
  checkPerson(source, 'profile')
  readOneOf(source, 'visibility', 'profile', ['public', 'private'])
  const dto = source as unknown as ProfileDto
  return { userId: dto.user_id, name: dto.name, avatarUrl: dto.avatar_url, visibility: dto.visibility }
}

export function parseMyLists(raw: unknown): MyList[] {
  const source = readEnvelope(raw, 'myLists')
  for (const [item, path] of readItems(source, 'lists', 'myLists')) {
    for (const key of ['id', 'title']) readString(item, key, path)
    readCount(item, 'place_count', path, 0)
  }
  return (source as unknown as MyListsDto).lists.map((list) => ({
    id: list.id,
    title: list.title,
    placeCount: list.place_count,
  }))
}

export function parsePublicProfiles(raw: unknown): PublicProfileSummary[] {
  const source = readEnvelope(raw, 'publicProfiles')
  for (const [item, path] of readItems(source, 'profiles', 'publicProfiles')) {
    checkPerson(item, path)
    readCount(item, 'place_count', path, 0)
    checkStrings(item, 'cities', path)
  }
  return (source as unknown as PublicProfilesDto).profiles.map((item) => ({
    userId: item.user_id,
    name: item.name,
    avatarUrl: item.avatar_url,
    placeCount: item.place_count,
    cities: [...item.cities],
  }))
}

export function parsePublicProfile(raw: unknown): PublicProfile {
  const source = readEnvelope(raw, 'publicProfile')
  const profile = source.profile
  if (!isDict(profile)) return malformed('publicProfile.profile', 'object')
  checkPerson(profile, 'publicProfile.profile')
  for (const [item, path] of readItems(source, 'places', 'publicProfile')) checkPlace(item, path, false)
  const dto = source as unknown as PublicProfileDto
  return {
    userId: dto.profile.user_id,
    name: dto.profile.name,
    avatarUrl: dto.profile.avatar_url,
    places: dto.places.map(toViewerPlace),
  }
}

/**
 * PlaceInput thành p_data của pl_save_place. Trường không có giá trị thì không gửi khóa (server hiểu là xóa), nên SQL
 * không bao giờ phải phân biệt null với vắng mặt. status, hidden và hai mảng luôn gửi.
 */
export function toPlaceData(input: PlaceInput): PlaceDataDto {
  return {
    name: input.name,
    city: input.city,
    status: input.status,
    ...(input.rating !== null ? { rating: input.rating } : {}),
    ...(input.dish ? { dish: input.dish } : {}),
    ...(input.priceBand ? { price_band: input.priceBand } : {}),
    meal_times: input.mealTimes,
    tags: input.tags,
    ...(input.address ? { address: input.address } : {}),
    ...(input.mapsUrl ? { maps_url: input.mapsUrl } : {}),
    // 0 là tọa độ hợp lệ nên so với null, không so theo đúng sai.
    ...(input.lat !== null ? { lat: input.lat } : {}),
    ...(input.lng !== null ? { lng: input.lng } : {}),
    ...(input.visitedMonth ? { visited_month: input.visitedMonth } : {}),
    ...(input.note ? { note: input.note } : {}),
    hidden: input.hidden,
  }
}
