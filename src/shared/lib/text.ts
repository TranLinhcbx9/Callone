/**
 * Xử lý chữ tiếng Việt dùng chung cho các module: bỏ dấu và chuẩn hóa để tìm kiếm.
 * Chỉ dùng hàm chuẩn của JS (normalize, regex Unicode), không phụ thuộc bảng ánh xạ tự viết.
 */

/** Bỏ dấu tiếng Việt, đổi đ thành d và Đ thành D. Giữ nguyên hoa thường và mọi ký tự khác. */
export function stripDiacritics(text: string): string {
  // đ và Đ là chữ cái riêng, NFD không tách ra dấu, nên phải đổi tay.
  return text.normalize('NFD').replace(/\p{M}+/gu, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
}

/** Dạng dùng để so khớp khi tìm kiếm: bỏ dấu, chữ thường, khoảng trắng liên tiếp thành một, cắt hai đầu. */
export function normalizeSearch(text: string): string {
  return stripDiacritics(text).toLowerCase().replace(/\s+/g, ' ').trim()
}
