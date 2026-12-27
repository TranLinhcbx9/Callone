/**
 * Trạng thái của nút "Mình đang ở đây". Trang gọi navigator.geolocation, component chỉ hiện kết quả.
 */
export type LocationState =
  | { status: 'idle' }
  | { status: 'locating' }
  /** Đã có tọa độ, đang chờ người dùng xác nhận. accuracy tính bằng mét (coords.accuracy). */
  | { status: 'found'; lat: number; lng: number; accuracy: number }
  /** Câu tiếng Việt, ví dụ "Trình duyệt chưa được phép lấy vị trí.". */
  | { status: 'error'; message: string }

/** Sai số lớn hơn mức này thì không nhận: chỉ đường sẽ tới nhầm chỗ. */
export const MAX_LOCATION_ACCURACY_M = 100
