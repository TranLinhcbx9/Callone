/**
 * "Mình đang ở đây": hỏi trình duyệt vị trí với độ chính xác cao. Hook chỉ báo kết quả; người dùng xem sai số và xác
 * nhận trong LocationField thì tọa độ mới vào bản nháp.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import type { LocationState } from '@/modules/places/components/location'

const IDLE: LocationState = { status: 'idle' }

/** maximumAge 0: vị trí nhớ sẵn có thể là chỗ trước đó, không phải quán đang ngồi. */
const OPTIONS: PositionOptions = { enableHighAccuracy: true, timeout: 20_000, maximumAge: 0 }

/** Khóa là GeolocationPositionError.code: 1 bị từ chối, 3 quá giờ. Còn lại là không xác định được. */
const MESSAGES: Readonly<Record<number, string>> = {
  1: 'Trình duyệt chưa được phép lấy vị trí. Bật quyền vị trí cho trang này rồi thử lại.',
  3: 'Lấy vị trí quá lâu. Ra chỗ thoáng rồi thử lại.',
}
const UNAVAILABLE = 'Chưa xác định được vị trí. Bật định vị (GPS) rồi thử lại.'

export function useLocationRequest() {
  const [location, setLocation] = useState<LocationState>(IDLE)
  /** Số của lần hỏi đang chờ: bỏ, hỏi lại hay rời trang thì câu trả lời cũ bị lờ đi. */
  const latest = useRef(0)

  useEffect(() => {
    const counter = latest
    return () => {
      counter.current += 1
    }
  }, [])

  const reset = useCallback(() => {
    latest.current += 1
    setLocation(IDLE)
  }, [])

  const locate = useCallback(() => {
    const request = ++latest.current
    setLocation({ status: 'locating' })
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (request !== latest.current) return
        setLocation({ status: 'found', lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy })
      },
      (error) => {
        if (request !== latest.current) return
        setLocation({ status: 'error', message: MESSAGES[error.code] ?? UNAVAILABLE })
      },
      OPTIONS,
    )
  }, [])

  const supported = typeof navigator !== 'undefined' && 'geolocation' in navigator
  return { location, locate: supported ? locate : undefined, reset }
}
