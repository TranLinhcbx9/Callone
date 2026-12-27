/**
 * Luật chữ của module Quán ăn, cùng định nghĩa với database (docs/contracts/places-api.md mục 3), để client báo lỗi
 * giống hệt server và nhận ra chuỗi rỗng trước khi gửi.
 */

/**
 * Lớp ký tự "trắng": mọi khoảng trắng Unicode và các ký tự rộng bằng không. Viết dạng nguồn regex (cần cờ u).
 * String.trim() không đủ vì bỏ sót NEL (U+0085) và U+200B tới U+200D, U+2060.
 */
export const BLANK_CHARS = '\\p{White_Space}\\u200b-\\u200d\\u2060\\ufeff'

const EDGE_BLANKS = new RegExp(`^[${BLANK_CHARS}]+|[${BLANK_CHARS}]+$`, 'gu')

/** Chuẩn hóa NFC rồi cắt ký tự trắng ở hai đầu. Bên trong chuỗi (kể cả xuống dòng) giữ nguyên. */
export function cleanText(text: string): string {
  return text.normalize('NFC').replace(EDGE_BLANKS, '')
}

/** Độ dài theo ký tự (code point) như char_length của Postgres, khác .length ở emoji. */
export function charLength(text: string): number {
  return Array.from(text).length
}

/** Khóa so trùng không phân biệt hoa thường nhưng vẫn phân biệt dấu ("bò" khác "bơ"). */
export function caseKey(text: string): string {
  return text.normalize('NFC').toLocaleLowerCase('vi-VN')
}
