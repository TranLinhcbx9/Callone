/* Chạy trong AudioWorklet: gom mẫu của micro rồi gửi về trang. Không ghi gì ra đầu ra nên không hú. */
const BATCH = 2048

class CaptureProcessor extends AudioWorkletProcessor {
  constructor() {
    super()
    this.buffer = new Float32Array(BATCH)
    this.length = 0
    this.stopped = false
    this.port.onmessage = (event) => {
      if (event.data === 'stop') this.stopped = true
    }
  }

  process(inputs) {
    if (this.stopped) return false
    const channel = inputs[0] && inputs[0][0]
    if (!channel) return true
    let from = 0
    while (from < channel.length) {
      const part = channel.subarray(from, from + BATCH - this.length)
      this.buffer.set(part, this.length)
      this.length += part.length
      from += part.length
      if (this.length === BATCH) {
        this.port.postMessage(this.buffer.slice())
        this.length = 0
      }
    }
    return true
  }
}

registerProcessor('callone-capture', CaptureProcessor)
