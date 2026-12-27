/**
 * Token nhóm do client sinh. Từ hợp đồng v1.1, bs_create_group và bs_rotate_token nhận token do client chọn
 * (p_token, p_new_token) và gửi lại cùng token thì server trả đúng kết quả cũ. Nhờ đó mất phản hồi giữa chừng
 * không còn làm mất link hay tạo trùng nhóm: client giữ token đã chọn và gửi lại y nguyên.
 * Cách sinh token nằm ở shared/lib/token để module khác dùng chung.
 */
export { newSecretToken as newGroupToken, toBase64Url } from '@/shared/lib/token'
