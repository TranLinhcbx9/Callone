/**
 * Chỗ duy nhất chạm micro. Thu PCM bằng AudioWorklet (dự phòng ScriptProcessor), phát lại bằng AudioBuffer.
 * Không MediaRecorder, không blob:. Một số "thế hệ" tăng ở mỗi ask, open, cancelOpen, dispose và được so lại
 * sau MỌI await: luồng âm về muộn thì tắt ngay, micro không bao giờ tự mở lại.
 */
import workletUrl from '@/modules/english/features/speak/audio/capture.worklet.js?url&no-inline'
import type { Take } from '@/modules/english/features/speak/domain/samples'

export type { Take }

export type MicProblem = 'blocked' | 'missing' | 'busy' | 'unsupported'

export interface MicHandle {
  /** Đóng micro rồi trả bản ghi thô. */
  finish(): Take
  /** Đóng micro, bỏ bản ghi. */
  discard(): void
}

export interface MicListener {
  samples(chunk: Float32Array<ArrayBuffer>, sampleRate: number): void
  /** Micro hỏng giữa chừng. Lúc này micro đã đóng. */
  lost(reason: MicProblem | 'interrupted'): void
}

export interface Recorder {
  readonly supported: boolean
  /** Gọi đồng bộ trong cú chạm. */
  prepare(): void
  /** Xin quyền rồi đóng luồng ngay. */
  ask(): Promise<void>
  open(on: MicListener): Promise<MicHandle>
  /** Hủy lần ask hay open đang chờ. */
  cancelOpen(): void
  /** Trả hàm dừng; onEnd không chạy khi bị dừng. */
  play(take: Take, onEnd: () => void): () => void
  /** Đóng mọi thứ. Vẫn dùng lại được. */
  dispose(): void
}

type SessionType = 'play-and-record' | 'playback' | 'auto'

export interface RecorderEnv {
  getUserMedia?: (constraints: MediaStreamConstraints) => Promise<MediaStream>
  createContext?: () => AudioContext
  createWorkletNode: (context: AudioContext) => AudioWorkletNode
  workletUrl: string
  /** Chỉ iPhone có. */
  audioSession?: () => { type: string } | undefined
}

/** Khử vọng, khử ồn, tự tăng âm: núm chỉnh khi thử máy thật. */
const CONSTRAINTS: MediaStreamConstraints = {
  audio: { channelCount: 1, echoCancellation: true, noiseSuppression: true, autoGainControl: true },
}
const WAIT_MS = 2000
const NO_FRAME_MS = 3000
const MUTE_MS = 2000
const SCRIPT_BUFFER = 2048

const namedError = (name: string) => Object.assign(new Error(name), { name })
const CANCELLED = 'CancelledError'

/** Lần mở bị chính app hủy: không phải lỗi để báo người dùng. */
export function isCancelled(error: unknown): boolean {
  return error instanceof Error && error.name === CANCELLED
}

export function micProblemOf(error: unknown): MicProblem {
  const name = typeof error === 'object' && error !== null && 'name' in error ? error.name : ''
  if (name === 'NotAllowedError' || name === 'SecurityError') return 'blocked'
  if (name === 'NotFoundError' || name === 'OverconstrainedError') return 'missing'
  if (name === 'NotSupportedError' || name === 'TypeError') return 'unsupported'
  return 'busy'
}

function browserEnv(): RecorderEnv {
  const devices = typeof navigator === 'undefined' ? undefined : navigator.mediaDevices
  return {
    getUserMedia: devices?.getUserMedia ? (constraints) => devices.getUserMedia(constraints) : undefined,
    createContext: typeof AudioContext === 'undefined' ? undefined : () => new AudioContext(),
    createWorkletNode: (context) => new AudioWorkletNode(context, 'callone-capture'),
    workletUrl,
    audioSession: () =>
      typeof navigator === 'undefined'
        ? undefined
        : (navigator as Navigator & { audioSession?: { type: string } }).audioSession,
  }
}

/** Chờ tối đa WAIT_MS. Hết giờ hay lỗi đều trả false. */
function within(promise: Promise<unknown>): Promise<boolean> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(false), WAIT_MS)
    const settle = (ok: boolean) => {
      clearTimeout(timer)
      resolve(ok)
    }
    promise.then(
      () => settle(true),
      () => settle(false),
    )
  })
}

const stopTracks = (stream: MediaStream) => stream.getTracks().forEach((track) => track.stop())

const needsResume = (context: AudioContext) => context.state !== 'running' && context.state !== 'closed'

export function createRecorder(env: RecorderEnv = browserEnv()): Recorder {
  let generation = 0
  let context: AudioContext | null = null
  /** addModule chạy một lần cho mỗi context. */
  let worklet: Promise<boolean> | null = null
  let active: MicHandle | null = null
  /** Luồng đã về nhưng đường thu chưa nối xong: micro đang sống nên phải tắt được ngay. */
  let waiting: MediaStream | null = null
  let stopPlayback: (() => void) | null = null

  const setSession = (type: SessionType) => {
    try {
      const session = env.audioSession?.()
      if (session) session.type = type
    } catch {
      // Trình duyệt từ chối thì thôi, vẫn thu và phát được.
    }
  }

  const ensureContext = (): AudioContext => {
    if (!context || context.state === 'closed') {
      if (!env.createContext) throw namedError('NotSupportedError')
      context = env.createContext()
      worklet = null
    }
    return context
  }

  const loadWorklet = (target: AudioContext): Promise<boolean> => {
    if (!worklet) {
      try {
        worklet = target.audioWorklet ? within(target.audioWorklet.addModule(env.workletUrl)) : Promise.resolve(false)
      } catch {
        worklet = Promise.resolve(false)
      }
    }
    return worklet
  }

  const stale = (mine: number) => mine !== generation

  const dropWaiting = () => {
    if (waiting) stopTracks(waiting)
    waiting = null
  }

  const getStream = async (mine: number): Promise<MediaStream> => {
    if (!env.getUserMedia) throw namedError('NotSupportedError')
    let stream: MediaStream
    try {
      stream = await env.getUserMedia(CONSTRAINTS)
    } catch (error) {
      if (stale(mine)) throw namedError(CANCELLED)
      setSession('playback')
      throw error
    }
    if (stale(mine)) {
      stopTracks(stream)
      throw namedError(CANCELLED)
    }
    return stream
  }

  /** Nối micro vào nút thu. Trả hàm tháo. */
  const connect = (
    target: AudioContext,
    stream: MediaStream,
    useWorklet: boolean,
    onChunk: (chunk: Float32Array<ArrayBuffer>) => void,
  ): (() => void) => {
    const source = target.createMediaStreamSource(stream)
    if (useWorklet) {
      try {
        const node = env.createWorkletNode(target)
        node.port.onmessage = (event: MessageEvent<Float32Array<ArrayBuffer>>) => onChunk(event.data)
        source.connect(node)
        // Đầu ra câm, nối để trình duyệt chịu kéo dữ liệu.
        node.connect(target.destination)
        return () => {
          node.port.onmessage = null
          node.port.postMessage('stop')
          source.disconnect()
          node.disconnect()
        }
      } catch {
        // Rơi xuống đường dự phòng.
      }
    }
    const node = target.createScriptProcessor(SCRIPT_BUFFER, 1, 1)
    node.onaudioprocess = (event) => onChunk(new Float32Array(event.inputBuffer.getChannelData(0)))
    source.connect(node)
    node.connect(target.destination)
    return () => {
      node.onaudioprocess = null
      source.disconnect()
      node.disconnect()
    }
  }

  const capture = (target: AudioContext, stream: MediaStream, useWorklet: boolean, on: MicListener): MicHandle => {
    const chunks: Float32Array[] = []
    const tracks = stream.getTracks()
    let closed = false
    let frameTimer: ReturnType<typeof setTimeout> | undefined
    let muteTimer: ReturnType<typeof setTimeout> | undefined
    let disconnect = () => {}

    const lose = (reason: MicProblem | 'interrupted') => {
      if (closed) return
      close()
      on.lost(reason)
    }
    const armWatchdog = () => {
      clearTimeout(frameTimer)
      frameTimer = setTimeout(() => lose('busy'), NO_FRAME_MS)
    }
    const onEnded = () => lose('interrupted')
    const onMute = () => {
      clearTimeout(muteTimer)
      muteTimer = setTimeout(() => lose('busy'), MUTE_MS)
    }
    const onUnmute = () => clearTimeout(muteTimer)
    const onState = () => {
      if ((target.state as string) === 'interrupted') lose('interrupted')
    }

    function close() {
      if (closed) return
      closed = true
      clearTimeout(frameTimer)
      clearTimeout(muteTimer)
      for (const track of tracks) {
        track.removeEventListener('ended', onEnded)
        track.removeEventListener('mute', onMute)
        track.removeEventListener('unmute', onUnmute)
      }
      target.removeEventListener('statechange', onState)
      try {
        disconnect()
      } finally {
        stopTracks(stream)
        setSession('playback')
      }
    }

    for (const track of tracks) {
      track.addEventListener('ended', onEnded)
      track.addEventListener('mute', onMute)
      track.addEventListener('unmute', onUnmute)
      if (track.muted) onMute()
    }
    target.addEventListener('statechange', onState)
    armWatchdog()
    try {
      disconnect = connect(target, stream, useWorklet, (chunk) => {
        if (closed) return
        armWatchdog()
        chunks.push(chunk)
        on.samples(chunk, target.sampleRate)
      })
    } catch {
      close()
      throw namedError('NotSupportedError')
    }

    return {
      finish() {
        close()
        const samples = new Float32Array(chunks.reduce((total, chunk) => total + chunk.length, 0))
        let at = 0
        for (const chunk of chunks) {
          samples.set(chunk, at)
          at += chunk.length
        }
        chunks.length = 0
        return { samples, sampleRate: target.sampleRate, ms: (samples.length / target.sampleRate) * 1000 }
      },
      discard() {
        close()
        chunks.length = 0
      },
    }
  }

  return {
    supported: Boolean(env.getUserMedia && env.createContext),

    prepare() {
      try {
        const target = ensureContext()
        if (needsResume(target)) void target.resume().catch(() => {})
        void loadWorklet(target)
      } catch {
        // Máy không có AudioContext: ask và open sẽ báo.
      }
    },

    async ask() {
      const mine = ++generation
      dropWaiting()
      setSession('play-and-record')
      const stream = await getStream(mine)
      stopTracks(stream)
      setSession('playback')
    },

    async open(on) {
      const mine = ++generation
      dropWaiting()
      active?.discard()
      stopPlayback?.()
      const target = ensureContext()
      setSession('play-and-record')
      if (needsResume(target)) {
        await within(target.resume())
        if (stale(mine)) throw namedError(CANCELLED)
      }
      const stream = await getStream(mine)
      waiting = stream
      const useWorklet = await loadWorklet(target)
      // Bị hủy trong lúc chờ thì cancelOpen, dispose hay lần mở mới đã tắt luồng này rồi.
      if (stale(mine)) throw namedError(CANCELLED)
      waiting = null
      active = capture(target, stream, useWorklet, on)
      return active
    },

    cancelOpen() {
      generation++
      dropWaiting()
      setSession('playback')
    },

    play(take, onEnd) {
      stopPlayback?.()
      let done = false
      let source: AudioBufferSourceNode | null = null
      const halt = () => {
        done = true
        clearTimeout(timer)
        if (!source) return
        source.onended = null
        try {
          source.stop()
          source.disconnect()
        } catch {
          // Chưa kịp start.
        }
      }
      const finish = () => {
        if (done) return
        halt()
        onEnd()
      }
      // Context bị treo thì onended không bao giờ tới: hẹn giờ để phát cả cuộc không đứng.
      const timer = setTimeout(finish, take.ms + 1000)
      stopPlayback = halt
      setSession('playback')
      try {
        const target = ensureContext()
        const start = () => {
          if (done) return
          const buffer = target.createBuffer(1, Math.max(1, take.samples.length), take.sampleRate)
          buffer.copyToChannel(take.samples, 0)
          source = target.createBufferSource()
          source.buffer = buffer
          source.connect(target.destination)
          source.onended = finish
          source.start()
        }
        if (needsResume(target)) void within(target.resume()).then(start)
        else start()
      } catch {
        // Không phát được thì hẹn giờ lo phần kết thúc.
      }
      return halt
    },

    dispose() {
      generation++
      dropWaiting()
      active?.discard()
      active = null
      stopPlayback?.()
      stopPlayback = null
      void context?.close().catch(() => {})
      context = null
      worklet = null
      setSession('auto')
    },
  }
}
