/** Nhận ra lúc người học nói xong, chỉ dựa vào mức âm. Thuần: khung âm đưa từ ngoài vào. */

/** Mọi con số chỉnh được sau khi thử máy thật. Mức tính bằng dBFS, thời gian bằng mili giây. */
export const DETECTOR = {
  /** Đoạn đầu không tính là nói: để đo nền và bỏ tiếng máy còn vọng. */
  calibrationMs: 300,
  silenceDb: -90,
  floorMin: -70,
  floorMax: -30,
  floorDefault: -50,
  floorRisePerSecond: 3,
  /** Bắt đầu nói khi vượt nền chừng này, và không thấp hơn onMinDb. */
  onAboveFloorDb: 12,
  onMinDb: -45,
  offBelowOnDb: 5,
  startWindowMs: 300,
  startSpeechMs: 150,
  minSpeechMs: 200,
  shortSpeechMs: 1500,
  shortPauseMs: 3000,
  longPauseMs: 2200,
  nudgeMs: 6000,
  silentMs: 15000,
  noisyRunMs: 10000,
  noisyGapMs: 300,
  capMs: 30000,
  audibleDb: -50,
} as const

/** Trần một lượt của chế độ nói theo từng câu. */
export const LINE_CAP_MS = 12_000

export type DetectorEvent = 'started' | 'nudge' | 'noisy' | 'end' | 'silent' | 'cap'

export interface TurnDetector {
  /** Trả sự kiện của khung này. Mỗi loại chỉ báo một lần. */
  push(levelDb: number, frameMs: number): DetectorEvent[]
  readonly started: boolean
  /** Có lúc nào vượt -50 dBFS sau 300ms đầu không: để quyết định giữ bản ghi khi bấm "Xong". */
  readonly audible: boolean
  /** 0 đến 1: phần khoảng im đã trôi qua, để vẽ vòng quanh nút "Xong". */
  readonly quiet: number
}

/** Mức RMS của một đoạn mẫu, tính bằng dBFS, sàn -90. */
export function levelOf(samples: Float32Array): number {
  if (samples.length === 0) return DETECTOR.silenceDb
  let sum = 0
  for (const sample of samples) sum += sample * sample
  return Math.max(DETECTOR.silenceDb, 10 * Math.log10(sum / samples.length))
}

const clampFloor = (db: number) => Math.min(DETECTOR.floorMax, Math.max(DETECTOR.floorMin, db))

/** `auto` false: không tự kết thúc ("end", "silent"), chỉ còn "Xong" và trần thời gian. */
export function createTurnDetector(auto: boolean, capMs: number = DETECTOR.capMs): TurnDetector {
  let time = 0
  let floor: number | null = null
  let lowest = Infinity
  let speaking = false
  let started = false
  let audible = false
  /** Tổng tiếng nói, khoảng im đang kéo dài, và đoạn nói chưa có khoảng nghỉ. */
  let speech = 0
  let pause = 0
  let run = 0
  const recent: { on: boolean; ms: number }[] = []
  const fired = new Set<DetectorEvent>()

  const pauseLimit = () => (speech < DETECTOR.shortSpeechMs ? DETECTOR.shortPauseMs : DETECTOR.longPauseMs)

  return {
    get started() {
      return started
    },
    get audible() {
      return audible
    },
    get quiet() {
      return auto && started && speech >= DETECTOR.minSpeechMs ? Math.min(1, pause / pauseLimit()) : 0
    },

    push(db, ms) {
      const events: DetectorEvent[] = []
      const fire = (event: DetectorEvent) => {
        if (fired.has(event)) return
        fired.add(event)
        events.push(event)
      }

      time += ms
      if (time <= DETECTOR.calibrationMs) {
        // Khung toàn số 0 là micro chưa chạy, không phải phòng yên.
        if (db > DETECTOR.silenceDb) lowest = Math.min(lowest, db)
        return events
      }
      if (db > DETECTOR.audibleDb) audible = true

      floor ??= clampFloor(lowest === Infinity ? DETECTOR.floorDefault : lowest)
      const onLevel = () => Math.max(floor! + DETECTOR.onAboveFloorDb, DETECTOR.onMinDb)
      if (db < floor) floor = Math.max(DETECTOR.floorMin, db)
      // Đang nói thì nền đứng yên, không thì giọng nói dài sẽ tự thành "nền".
      else if (!speaking && db < onLevel()) {
        floor = Math.min(DETECTOR.floorMax, db, floor + (DETECTOR.floorRisePerSecond * ms) / 1000)
      }
      if (speaking) speaking = db >= onLevel() - DETECTOR.offBelowOnDb
      else speaking = db >= onLevel()

      recent.push({ on: speaking, ms })
      while (recent.reduce((total, frame) => total + frame.ms, 0) > DETECTOR.startWindowMs) recent.shift()

      if (speaking) {
        speech += ms
        run += ms
        pause = 0
      } else {
        pause += ms
        if (pause >= DETECTOR.noisyGapMs) run = 0
      }

      if (!started && recent.reduce((total, frame) => total + (frame.on ? frame.ms : 0), 0) >= DETECTOR.startSpeechMs) {
        started = true
        fire('started')
      }
      if (auto && started && speech >= DETECTOR.minSpeechMs && pause >= pauseLimit()) fire('end')
      if (!started && time >= DETECTOR.nudgeMs) fire('nudge')
      if (auto && !fired.has('end') && speech < DETECTOR.minSpeechMs && time >= DETECTOR.silentMs) fire('silent')
      if (run >= DETECTOR.noisyRunMs) fire('noisy')
      if (time >= capMs) fire('cap')
      return events
    },
  }
}
