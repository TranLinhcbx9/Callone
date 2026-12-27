import type { SyntheticEvent } from 'react'

const hold = (event: SyntheticEvent) => event.preventDefault()

/** Chạm nút mà ô chữ không mất focus, nên bàn phím điện thoại không đóng. */
export const keepKeyboard = { onPointerDown: hold, onMouseDown: hold }
