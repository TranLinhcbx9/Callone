import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createRecorder,
  isCancelled,
  micProblemOf,
  type MicListener,
  type RecorderEnv,
} from '@/modules/english/features/speak/audio/recorder'

class FakeTrack extends EventTarget {
  muted = false
  stopped = false
  stop() {
    this.stopped = true
  }
}

const node = () => ({ connect: vi.fn<() => void>(), disconnect: vi.fn<() => void>() })

function setup(options: { addModule?: () => Promise<void> } = {}) {
  const tracks: FakeTrack[] = []
  const port = { onmessage: null as ((event: { data: Float32Array }) => void) | null, postMessage: vi.fn<() => void>() }
  const script = { ...node(), onaudioprocess: null as ((event: unknown) => void) | null }
  const sources: { start: ReturnType<typeof vi.fn>; stop: ReturnType<typeof vi.fn>; onended: (() => void) | null }[] = []
  const context = Object.assign(new EventTarget(), {
    state: 'running',
    sampleRate: 1000,
    destination: {},
    audioWorklet: { addModule: vi.fn<() => Promise<void>>(options.addModule ?? (() => Promise.resolve())) },
    resume: vi.fn<() => Promise<void>>(() => Promise.resolve()),
    close: vi.fn<() => Promise<void>>(() => Promise.resolve()),
    createMediaStreamSource: () => node(),
    createScriptProcessor: vi.fn<(...args: number[]) => typeof script>(() => script),
    createBuffer: () => ({ copyToChannel: vi.fn<() => void>() }),
    createBufferSource: () => {
      const source = { ...node(), start: vi.fn<() => void>(), stop: vi.fn<() => void>(), onended: null as (() => void) | null }
      sources.push(source)
      return source
    },
  })
  const stream = () => {
    const track = new FakeTrack()
    tracks.push(track)
    return { getTracks: () => [track] } as unknown as MediaStream
  }
  const getUserMedia = vi.fn<() => Promise<MediaStream>>(() => Promise.resolve(stream()))
  const session = { type: 'auto' }
  const env: RecorderEnv = {
    getUserMedia,
    createContext: () => context as unknown as AudioContext,
    createWorkletNode: () => ({ ...node(), port }) as unknown as AudioWorkletNode,
    workletUrl: '/worklet.js',
    audioSession: () => session,
  }
  const on = { samples: vi.fn<MicListener['samples']>(), lost: vi.fn<MicListener['lost']>() } satisfies MicListener
  return { recorder: createRecorder(env), env, context, tracks, port, script, sources, getUserMedia, stream, session, on }
}

const flush = () => vi.advanceTimersByTimeAsync(0)
const frame = (value = 0.5) => ({ data: new Float32Array(100).fill(value) })
const TAKE = { samples: new Float32Array(1000), sampleRate: 1000, ms: 1000 }

beforeEach(() => void vi.useFakeTimers())
afterEach(() => void vi.useRealTimers())

describe('micProblemOf', () => {
  it.each([
    ['NotAllowedError', 'blocked'],
    ['SecurityError', 'blocked'],
    ['NotFoundError', 'missing'],
    ['NotReadableError', 'busy'],
    ['AbortError', 'busy'],
    ['InvalidStateError', 'busy'],
    ['NotSupportedError', 'unsupported'],
    ['TypeError', 'unsupported'],
    ['Error', 'busy'],
  ])('%s là %s', (name, problem) => {
    expect(micProblemOf({ name })).toBe(problem)
  })
})

describe('createRecorder', () => {
  it('ask đóng luồng ngay', async () => {
    const { recorder, tracks, session } = setup()
    await recorder.ask()
    expect(tracks[0]!.stopped).toBe(true)
    expect(session.type).toBe('playback')
  })

  it('open thu mẫu, finish đóng micro rồi trả bản ghi', async () => {
    const { recorder, tracks, port, on, session } = setup()
    const handle = await recorder.open(on)
    expect(session.type).toBe('play-and-record')
    port.onmessage!(frame())
    port.onmessage!(frame())
    expect(on.samples).toHaveBeenCalledTimes(2)
    const take = handle.finish()
    expect(take.ms).toBe(200)
    expect(take.samples[150]).toBe(0.5)
    expect(tracks[0]!.stopped).toBe(true)
    expect(port.postMessage).toHaveBeenCalledWith('stop')
    expect(session.type).toBe('playback')
  })

  it.each(['cancelOpen', 'dispose'] as const)('%s trong lúc chờ: luồng về muộn bị tắt ngay', async (method) => {
    const { recorder, tracks, stream, getUserMedia, on } = setup()
    let give = () => {}
    getUserMedia.mockImplementationOnce(() => new Promise((resolve) => (give = () => resolve(stream()))))
    const opened = recorder.open(on).catch((error: unknown) => error)
    await flush()
    recorder[method]()
    give()
    expect(isCancelled(await opened)).toBe(true)
    expect(tracks[0]!.stopped).toBe(true)
  })

  it.each(['cancelOpen', 'dispose'] as const)('%s khi luồng đã về mà worklet còn đang tải: micro tắt ngay', async (method) => {
    const { recorder, tracks, on } = setup({ addModule: () => new Promise<void>(() => {}) })
    const opened = recorder.open(on).catch((error: unknown) => error)
    await flush()
    expect(tracks[0]!.stopped).toBe(false)
    recorder[method]()
    expect(tracks[0]!.stopped).toBe(true)
    await vi.advanceTimersByTimeAsync(2000)
    expect(isCancelled(await opened)).toBe(true)
    expect(on.lost).not.toHaveBeenCalled()
  })

  it('dùng lại được sau dispose', async () => {
    const { recorder, on } = setup()
    recorder.dispose()
    await expect(recorder.open(on)).resolves.toBeDefined()
  })

  it.each([
    ['lỗi', () => Promise.reject(new Error('csp'))],
    ['quá hạn', () => new Promise<void>(() => {})],
  ])('addModule %s thì dùng ScriptProcessor', async (_, addModule) => {
    const { recorder, script, context, on } = setup({ addModule })
    const opened = recorder.open(on)
    await vi.advanceTimersByTimeAsync(2000)
    const handle = await opened
    expect(context.createScriptProcessor).toHaveBeenCalledWith(2048, 1, 1)
    script.onaudioprocess!({ inputBuffer: { getChannelData: () => new Float32Array(50).fill(0.25) } })
    expect(handle.finish().samples).toHaveLength(50)
  })

  it('cả hai đường thu đều hỏng thì unsupported và tắt luồng', async () => {
    const { recorder, context, tracks, on } = setup({ addModule: () => Promise.reject(new Error('no')) })
    context.createScriptProcessor.mockImplementation(() => {
      throw new Error('no')
    })
    const error = await recorder.open(on).catch((reason: unknown) => reason)
    expect(micProblemOf(error)).toBe('unsupported')
    expect(tracks[0]!.stopped).toBe(true)
  })

  it('3 giây không có khung âm thì busy; mỗi khung hẹn lại', async () => {
    const { recorder, port, on, tracks } = setup()
    await recorder.open(on)
    await vi.advanceTimersByTimeAsync(2500)
    port.onmessage!(frame())
    await vi.advanceTimersByTimeAsync(2500)
    expect(on.lost).not.toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(600)
    expect(on.lost).toHaveBeenCalledExactlyOnceWith('busy')
    expect(tracks[0]!.stopped).toBe(true)
  })

  it('track ended là bị ngắt, mute quá 2 giây là bận', async () => {
    const ended = setup()
    await ended.recorder.open(ended.on)
    ended.tracks[0]!.dispatchEvent(new Event('ended'))
    expect(ended.on.lost).toHaveBeenCalledWith('interrupted')

    const muted = setup()
    await muted.recorder.open(muted.on)
    muted.tracks[0]!.dispatchEvent(new Event('mute'))
    await vi.advanceTimersByTimeAsync(2000)
    expect(muted.on.lost).toHaveBeenCalledWith('busy')
  })

  it('play: hẹn giờ dự phòng gọi onEnd đúng một lần', async () => {
    const { recorder, sources } = setup()
    const onEnd = vi.fn<() => void>()
    recorder.play(TAKE, onEnd)
    await vi.advanceTimersByTimeAsync(2000)
    sources[0]!.onended?.()
    expect(sources[0]!.start).toHaveBeenCalled()
    expect(onEnd).toHaveBeenCalledOnce()
  })

  it('play: đã dừng thì không gọi onEnd', async () => {
    const { recorder, sources } = setup()
    const onEnd = vi.fn<() => void>()
    recorder.play(TAKE, onEnd)()
    await vi.advanceTimersByTimeAsync(3000)
    expect(sources[0]!.stop).toHaveBeenCalled()
    expect(onEnd).not.toHaveBeenCalled()
  })

  it('không có mediaDevices thì không hỗ trợ', async () => {
    const { env } = setup()
    const recorder = createRecorder({ ...env, getUserMedia: undefined })
    expect(recorder.supported).toBe(false)
    const error = await recorder.ask().catch((reason: unknown) => reason)
    expect(micProblemOf(error)).toBe('unsupported')
  })

  it('mở lần mới thì tắt micro của lần trước', async () => {
    const { recorder, tracks, on } = setup()
    await recorder.open(on)
    await recorder.open(on)
    expect(tracks.map((track) => track.stopped)).toEqual([true, false])
  })

  it('hủy lúc đang chờ resume thì không xin micro nữa', async () => {
    const { recorder, context, getUserMedia, on } = setup()
    context.state = 'suspended'
    context.resume.mockImplementationOnce(() => new Promise<void>(() => {}))
    const opened = recorder.open(on).catch((error: unknown) => error)
    recorder.cancelOpen()
    await vi.advanceTimersByTimeAsync(2000)
    expect(isCancelled(await opened)).toBe(true)
    expect(getUserMedia).not.toHaveBeenCalled()
  })

  it('xin quyền bị từ chối sau khi đã hủy thì không báo lỗi cho người học', async () => {
    const { recorder, getUserMedia } = setup()
    let refuse = () => {}
    getUserMedia.mockImplementationOnce(
      () => new Promise((_, reject) => (refuse = () => reject(Object.assign(new Error(), { name: 'NotAllowedError' })))),
    )
    const asked = recorder.ask().catch((error: unknown) => error)
    recorder.cancelOpen()
    refuse()
    expect(isCancelled(await asked)).toBe(true)
  })

  it('context bị ngắt thì báo interrupted và tắt micro', async () => {
    const { recorder, context, tracks, on } = setup()
    await recorder.open(on)
    context.state = 'interrupted'
    context.dispatchEvent(new Event('statechange'))
    expect(on.lost).toHaveBeenCalledExactlyOnceWith('interrupted')
    expect(tracks[0]!.stopped).toBe(true)
  })

  it('dispose tắt micro ngay, đóng context, trả audioSession về auto', async () => {
    const { recorder, context, tracks, session, on } = setup()
    await recorder.open(on)
    recorder.dispose()
    expect(tracks[0]!.stopped).toBe(true)
    expect(context.close).toHaveBeenCalled()
    expect(session.type).toBe('auto')
  })

  it('phát bản mới thì dừng bản đang phát, bản cũ không báo xong', async () => {
    const { recorder, sources } = setup()
    const first = vi.fn<() => void>()
    const second = vi.fn<() => void>()
    recorder.play(TAKE, first)
    recorder.play(TAKE, second)
    expect(sources[0]!.stop).toHaveBeenCalled()
    await vi.advanceTimersByTimeAsync(2000)
    expect(first).not.toHaveBeenCalled()
    expect(second).toHaveBeenCalledOnce()
  })
})
