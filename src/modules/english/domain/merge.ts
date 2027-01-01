/**
 * Gộp 3 bên cho đồng bộ: bản gốc (lần đồng bộ trước), bản trên máy và bản trên server.
 * Một bên đổi thì lấy bên đó, cả hai đổi thì lấy máy, không có bản gốc thì lấy hợp của hai bên.
 * Làm trên JSON thô, không qua hàm đọc của từng khóa, để trường mà bản app mới hơn ghi không bị rơi.
 * undefined nghĩa là "không có".
 */
export const SYNC_KEYS = [
  'progress',
  'words',
  'settings',
  'days',
  'talk',
  'phrases',
  'listen',
  'dictation',
  'speak',
  'quick',
] as const

export type SyncKey = (typeof SYNC_KEYS)[number]

/** Khóa giữ bản gốc, không đồng bộ. */
export const SYNC_META_KEY = 'sync'

type Json = Record<string, unknown>
/** value: lấy cả khối; map: theo từng id; set: theo từng phần tử. */
type Unit = 'value' | 'map' | 'set'

const isRecord = (value: unknown): value is Json => typeof value === 'object' && value !== null && !Array.isArray(value)
const asRecord = (value: unknown): Json => (isRecord(value) ? value : {})
const asList = (value: unknown): unknown[] => (Array.isArray(value) ? value : [])

/** So theo nội dung, không theo thứ tự trường: jsonb của Postgres xếp lại trường. */
export function sameJson(a: unknown, b: unknown): boolean {
  if (a === b) return true
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((item, i) => sameJson(item, b[i]))
  if (!isRecord(a) || !isRecord(b)) return false
  const keys = Object.keys(a)
  return keys.length === Object.keys(b).length && keys.every((key) => Object.hasOwn(b, key) && sameJson(a[key], b[key]))
}

export function hasShape(key: SyncKey, value: unknown): boolean {
  return key === 'words' || key === 'days' ? Array.isArray(value) : isRecord(value)
}

function mergeValue(base: unknown, local: unknown, remote: unknown): unknown {
  if (sameJson(local, remote)) return local
  if (base === undefined) return local === undefined ? remote : local
  return sameJson(local, base) ? remote : local
}

const own = (record: Json, id: string): unknown => (Object.hasOwn(record, id) ? record[id] : undefined)

function mergeMap(base: unknown, local: unknown, remote: unknown): Json {
  const [b, l, r] = [asRecord(base), asRecord(local), asRecord(remote)]
  const ids = new Set([...Object.keys(r), ...Object.keys(l)])
  return Object.fromEntries(
    [...ids].flatMap((id) => {
      const value = mergeValue(own(b, id), own(l, id), own(r, id))
      return value === undefined ? [] : [[id, value] as const]
    }),
  )
}

/** Phần chỉ có trên server đứng trước, phần trên máy đứng sau: các danh sách này để cái mới nhất ở cuối. */
function mergeSet(base: unknown, local: unknown, remote: unknown): unknown[] {
  const [l, r] = [asList(local), asList(remote)]
  if (base !== undefined && sameJson(local, base)) return r
  if (base !== undefined && sameJson(remote, base)) return l
  const before = new Set(asList(base))
  const [mine, theirs] = [new Set(l), new Set(r)]
  // Một bên có, một bên không: nằm trong bản gốc nghĩa là bên kia đã xóa, không thì bên này mới thêm.
  const keep = (item: unknown) => base === undefined || (mine.has(item) && theirs.has(item)) || !before.has(item)
  return [...new Set([...r.filter((item) => !mine.has(item)), ...l])].filter(keep)
}

const MERGERS: Record<Unit, (base: unknown, local: unknown, remote: unknown) => unknown> = {
  value: mergeValue,
  map: mergeMap,
  set: mergeSet,
}

/** Khóa là một object gồm nhiều trường, mỗi trường một đơn vị gộp. Trường không kê ở đây gộp nguyên khối. */
function mergeFields(units: Readonly<Record<string, Unit>>, base: unknown, local: unknown, remote: unknown): Json {
  const [b, l, r] = [asRecord(base), asRecord(local), asRecord(remote)]
  const fields = new Set([...Object.keys(r), ...Object.keys(l)])
  return Object.fromEntries(
    [...fields].flatMap((field) => {
      const unit = units[field] ?? 'value'
      const value = MERGERS[unit](own(b, field), own(l, field), own(r, field))
      return value === undefined ? [] : [[field, value] as const]
    }),
  )
}

const FIELDS: Partial<Record<SyncKey, Readonly<Record<string, Unit>>>> = {
  settings: { disabledTopics: 'set' },
  listen: { missed: 'set' },
  quick: { missed: 'set' },
  speak: { done: 'map', again: 'set' },
  dictation: { drafts: 'map', done: 'map' },
}

/** Từ tự thêm gộp theo từng id, giữ thứ tự thêm. */
function mergeWords(base: unknown, local: unknown, remote: unknown): unknown[] {
  if (base !== undefined && sameJson(local, base)) return asList(remote)
  if (base !== undefined && sameJson(remote, base)) return asList(local)
  const byId = (list: unknown): Json =>
    Object.fromEntries(
      asList(list).flatMap((word) => (isRecord(word) && typeof word.id === 'string' ? [[word.id, word] as const] : [])),
    )
  return Object.values(mergeMap(byId(base), byId(local), byId(remote)))
}

/** Trả undefined khi cả máy lẫn server đều chưa có khóa này. */
export function mergeKey(key: SyncKey, base: unknown, local: unknown, remote: unknown): unknown {
  // Thiếu hoặc hỏng hẳn một bên thì lấy bên kia: không bao giờ vì thế mà xóa.
  if (!hasShape(key, local)) return hasShape(key, remote) ? remote : undefined
  if (!hasShape(key, remote)) return local
  const ancestor = hasShape(key, base) ? base : undefined

  if (key === 'progress' || key === 'phrases' || key === 'talk') return mergeMap(ancestor, local, remote)
  if (key === 'words') return mergeWords(ancestor, local, remote)
  if (key === 'days') return mergeSet(ancestor, local, remote).sort()
  return mergeFields(FIELDS[key] ?? {}, ancestor, local, remote)
}
