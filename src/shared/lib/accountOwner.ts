/**
 * Máy này đang thuộc tài khoản nào (callone:account:owner). Đọc được ngay, không chờ mạng, nên dữ liệu theo tài khoản
 * vẫn lưu được khi offline hay khi phiên đăng nhập hết hạn. Chỉ bị xóa khi người dùng bấm Đăng xuất.
 */
import { createModuleStorage, type ModuleStorage } from '@/shared/lib/storage'

const storage: ModuleStorage = createModuleStorage('account')

export function getOwnerId(): string | null {
  const id = storage.get<unknown>('owner', null)
  return typeof id === 'string' && id !== '' ? id : null
}

export function setOwnerId(id: string): void {
  storage.set('owner', id)
}

export function clearOwnerId(): void {
  storage.remove('owner')
}
