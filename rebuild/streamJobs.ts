import { streamBlockKey } from './streamBlock'
import { packetBytes, type StreamPacket, type StreamRequest } from './streamPacket'

type Pending = { request: StreamRequest, cancel: () => void }
type Start = (request: StreamRequest, accept: (packet: StreamPacket) => void, fail: () => void) => () => void
export type StreamJobLimits = { workers: number, packet: number, active: number, ready: number }

/** Reserve a whole packet slot for every live worker before starting it.
 * Completed packets consume their actual transferred backing-store sizes. */
export function streamJobs(seed: number, revision: number, limits: StreamJobLimits, start: Start) {
  const active = new Map<number, Pending>(), ready = new Map<number, StreamPacket>()
  let epoch = 0, serial = 0, readyBytes = 0, stale = 0, failed = 0
  let peakActive = 0, peakReady = 0, peakPacketBytes = 0, completed = 0, peakDeliveryMs = 0
  function request(block: number) {
    if (active.has(block) || ready.has(block) || active.size >= limits.workers ||
        (active.size + 1) * limits.packet > limits.active ||
        readyBytes + (active.size + 1) * limits.packet > limits.ready) return false
    const job = { seed, revision, epoch, serial: ++serial, block, maxPacketBytes: limits.packet }
    const pending: Pending = { request: job, cancel: () => {} }
    active.set(block, pending)
    peakActive = Math.max(peakActive, active.size * limits.packet)
    const launched = Date.now()
    const current = () => active.get(block) === pending
    const fail = () => { if (current()) { active.delete(block); failed++ } }
    const accept = (packet: StreamPacket) => {
      if (!current()) { stale++; return }
      if (packet.epoch !== epoch || packet.serial !== job.serial || packet.seed !== seed ||
          packet.block !== block || packet.revision !== revision ||
          packet.key !== streamBlockKey(seed, block, 'surface', revision)) { fail(); return }
      const bytes = packetBytes(packet)
      if (bytes > limits.packet) { fail(); return }
      active.delete(block)
      completed++
      peakPacketBytes = Math.max(peakPacketBytes, bytes)
      peakDeliveryMs = Math.max(peakDeliveryMs, Date.now() - launched)
      ready.set(block, packet)
      readyBytes += bytes
      peakReady = Math.max(peakReady, readyBytes)
    }
    try { pending.cancel = start(job, accept, fail) } catch { fail() }
    return true
  }
  function take(block: number) {
    const packet = ready.get(block)
    if (packet) { ready.delete(block); readyBytes -= packetBytes(packet) }
    return packet
  }
  function discard(block: number) {
    const pending = active.get(block)
    if (pending) { active.delete(block); pending.cancel() }
    take(block)
  }
  function reset() {
    epoch++
    for (const block of [...active.keys(), ...ready.keys()]) discard(block)
  }
  return { request, take, discard, reset,
    get blocks() { return [...active.keys(), ...ready.keys()] },
    stats: () => ({ epoch, activeJobs: active.size, activeBytes: active.size * limits.packet,
      readyBytes, peakActive, peakReady, peakPacketBytes, completed, peakDeliveryMs, stale, failed }) }
}

export function streamWorkerPool() {
  const idle: Worker[] = []
  const start: Start = (request, accept, fail) => {
    const worker = idle.pop() ?? new Worker(new URL('./streamMesh.worker.ts', import.meta.url), {type:'module'})
    let settled = false
    function cancel() {
      if (settled) return
      settled = true
      worker.terminate()
    }
    worker.onmessage = event => {
      if (!settled) { settled = true; idle.push(worker) }
      accept(event.data)
    }
    worker.onmessageerror = worker.onerror = () => { cancel(); fail() }
    worker.postMessage(request)
    return cancel
  }
  return { start, clear() { for (const worker of idle.splice(0)) worker.terminate() } }
}
