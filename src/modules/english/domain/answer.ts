/** Chấm chữ người dùng gõ, dựng gợi ý và so nghĩa. */

const BLANK = '_____'

/** Bỏ dấu và hoa thường để tìm: "Cơm Đường" thành "com duong". */
export function foldText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
}

/** Cách viết kiểu Anh của những từ trong kho viết kiểu Mỹ: gõ thế cũng là đúng. */
const VARIANTS = new Map([
  ['colour', 'color'],
  ['neighbour', 'neighbor'],
])

function normalizeAnswer(text: string): string {
  return text
    .toLowerCase()
    // Bàn phím điện thoại hay đổi dấu ' thành dấu nháy cong.
    .replace(/[‘’]/g, "'")
    // "e-mail", "hard-working" cũng là "email", "hardworking".
    .replace(/-/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?,;]+$/, '')
    .trim()
    .split(' ')
    .map((part) => VARIANTS.get(part) ?? part)
    .join(' ')
}

/** Đúng nếu khớp đáp án, cho phép thêm "to", "a", "an", "the" ở đầu. */
export function isCorrectAnswer(input: string, en: string): boolean {
  const given = normalizeAnswer(input)
  const expected = normalizeAnswer(en)
  if (given === '') return false
  return given === expected || given.replace(/^(to|a|an|the) /, '') === expected
}

/** Câu ví dụ che đi từ cần đoán. Không che khi từ đó nằm giữa một từ khác. */
export function maskExample(example: string, en: string): string {
  const escaped = en.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  // \p{L}: chữ có dấu cũng là chữ, để từ tự thêm như "café" không bị cắt giữa chừng.
  const whole = new RegExp(`(^|[^\\p{L}'])${escaped}(?![\\p{L}'])`, 'giu')
  return example.replace(whole, `$1${BLANK}`)
}

export function letterHint(en: string): { first: string; letters: number; words: number } {
  const trimmed = en.trim()
  return {
    first: trimmed.charAt(0),
    letters: trimmed.replace(/[^\p{L}]/gu, '').length,
    words: trimmed.split(/\s+/).length,
  }
}

function meanings(vi: string): string[] {
  return vi
    .normalize('NFC')
    .toLowerCase()
    .replace(/\([^)]*\)/g, ' ')
    .split(/[,;/]/)
    .map((part) => part.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
}

/** Hai nghĩa có phần trùng nhau thì không được đặt cạnh nhau làm lựa chọn: cả hai đều đúng. */
export function meaningsOverlap(a: string, b: string): boolean {
  const other = new Set(meanings(b))
  return meanings(a).some((part) => other.has(part))
}
