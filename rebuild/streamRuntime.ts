import { horizonReady } from './streamHorizon'
import { observeBiomes } from './biomePlaytest'
import { MeshLambertMaterial, Scene } from 'three'
import { streamBlockAt } from './streamBlock'
import { streamDetail } from './streamDetail'
import { streamDemand } from './streamDemand'
import { streamJobs, streamWorkerPool } from './streamJobs'
import { streamMesh } from './streamMesh'
import { packStreamMesh, type StreamPacket } from './streamPacket'
import { streamResident } from './streamResident'
import { streamSurface, type StreamSurface } from './streamSurface'
import { streamContact } from './streamContact'

const mib = 1024 * 1024
const limits = { workers: 2, active: 8 * mib, ready: 12 * mib, packet: 4 * mib }

export function streamRuntime(seed: number, land: Scene, material: MeshLambertMaterial,
  workers = true, visibility = 6500, reference = false, biomes = false) {
  const revision = biomes ? (reference ? 3 : 2) : 1
  const pool = streamWorkerPool()
  const jobs = streamJobs(seed, revision, limits, workers ? pool.start : (job, accept) => {
    accept(packStreamMesh(job, streamMesh(seed, job.block, true, biomes))); return () => {}
  })
  const residentLimit=(reference?360:144)*mib
  const cache = streamResident<StreamSurface>(residentLimit)
  const contact = streamContact(block => cache.records.get(block))
  let peakBuildMs = 0, peakInstallMs = 0, synchronousLoads = 0, installs = 0
  const detail = streamDetail(), fineRadius = { value: 0 }, observerZ = { value: 0 }
  let lastZ = NaN, lastVelocity = 0, lastPlan = streamDemand(0, 0, 2000, visibility)
  let pinned = new Set<number>()
  const trace = observeBiomes || typeof location !== 'undefined' && new URLSearchParams(location.search).get('previewStats')==='1'
  function signal(detail: Record<string,unknown>) {
    if(trace) window.dispatchEvent(new CustomEvent('blackout-stream-evidence',{detail}))
  }
  let combinedPeak={bytes:0,activeReservation:0,readyBytes:0,residentCpu:0,residentGpu:0}
  function measureBudget(){
    const j=jobs.stats(),bytes=j.activeBytes+j.readyBytes+cache.stats().bytes
    if(bytes>combinedPeak.bytes){
      let residentCpu=0,residentGpu=0
      for(const s of cache.records.values()){residentCpu+=s.cpuBytes;residentGpu+=s.gpuBytes}
      combinedPeak={bytes,activeReservation:j.activeBytes,readyBytes:j.readyBytes,residentCpu,residentGpu}
    }
  }
  let uploads = 0, uploadedBytes = 0
  function install(packet: StreamPacket) {
    const start = Date.now()
    const surface = streamSurface(packet, material)
    if (!cache.admit(surface, pinned)) return false
    const waitForUpload = new Set<import('three').BufferAttribute>()
    for (const part of surface.draws.group.children) {
      part.frustumCulled = !reference
      const geometry = (part as import('three').Mesh).geometry
      for (const attribute of [...Object.values(geometry.attributes), geometry.index]) {
        if (!attribute || !('onUpload' in attribute) || waitForUpload.has(attribute)) continue
        waitForUpload.add(attribute)
        attribute.onUpload(function() {
          if (!waitForUpload.delete(attribute)) return
          uploadedBytes += attribute.array.byteLength
          uploads++
          attribute.onUpload(() => {})
        })
      }
    }
    land.add(surface.draws.group)
    measureBudget()
    signal({type:'ready',block:packet.block,serial:packet.serial,key:packet.key,at:Date.now(),...jobs.stats()})
    peakBuildMs = Math.max(peakBuildMs, packet.buildMs)
    peakInstallMs = Math.max(peakInstallMs, Date.now() - start)
    installs++
    return true
  }
  function plan(z: number) {
    const velocity = Number.isFinite(lastZ) && z !== lastZ ? Math.sign(z - lastZ) : lastVelocity
    const latency = Math.min(4500, Math.max(2000, 2 * (Math.max(peakBuildMs, jobs.stats().peakDeliveryMs) + peakInstallMs)))
    lastPlan = streamDemand(z, velocity, latency, visibility)
    lastVelocity = velocity; lastZ = z
    pinned = new Set(lastPlan.filter(d => d.contact).map(d => d.block))
  }
  function tick(z: number, uploadLimit = 1) {
    plan(z)
    const wanted = new Set(lastPlan.map(d => d.block))
    cache.trimOutside(wanted, 4)
    for (const block of jobs.blocks) if (!wanted.has(block)) jobs.discard(block)
    for (const { block } of lastPlan) {
      if (cache.records.has(block)) continue
      if (uploadLimit > 0) {
        const packet = jobs.take(block)
        if (packet && install(packet)) { uploadLimit--; continue }
      }
      jobs.request(block)
      measureBudget()
    }
    if (biomes && !reference) {
      const drawn = new Set<number>()
      for (const surface of cache.records.values()) for (const shell of surface.horizon) {
        shell.mesh.visible = !cache.records.has(shell.block) && !drawn.has(shell.block)
        drawn.add(shell.block)
      }
    }
    cache.touch(streamBlockAt(z))
    observerZ.value = z
    fineRadius.value = detail.update(lastPlan.every(d => cache.records.has(d.block)), cache.stats().bytes > 136 * mib)
  }
  function beforeMovement(z: number) {
    // The 80 ms physics ceiling permits 40 m at maximum nitro. Another
    // 24 m encloses the calibrated 16 m hull including camera/floor probes.
    for (let block = streamBlockAt(z - 64); block <= streamBlockAt(z + 64); block++) {
      if (cache.records.has(block)) continue
      let packet = jobs.take(block)
      if (!packet) {
        jobs.discard(block)
        synchronousLoads++
        packet = packStreamMesh({ seed, block, revision, epoch: jobs.stats().epoch, serial: 0 },
          streamMesh(seed, block, true, biomes))
      }
      if (!install(packet)) throw new Error('Contact working set exceeds resident budget')
    }
  }
  function verifyMovement(z:number) {
    beforeMovement(z)
    if (!trace) return
    const checked=[]
    for(let block=streamBlockAt(z-64);block<=streamBlockAt(z+64);block++){
      const s=cache.records.get(block)!
      checked.push({block,serial:s.serial,attached:s.draws.group.parent===land,faces:s.triangles,cells:s.contacts.cellBytes})
    }
    signal({type:'before',z,checked,epoch:jobs.stats().epoch})
  }
  async function prime(z: number, progress: (done: number, total: number) => void) {
    if(revision===2)await horizonReady
    tick(z, 2)
    const initial = lastPlan.map(d => d.block)
    const start = Date.now()
    while (!initial.every(block => cache.records.has(block))) {
      if (Date.now() - start > 120000) throw new Error('Streaming preload timed out')
      tick(z, 2)
      progress(initial.filter(block => cache.records.has(block)).length, initial.length)
      await new Promise(resolve => setTimeout(resolve, 4))
    }
    progress(initial.length, initial.length)
  }
  function reset() { jobs.reset(); pool.clear(); cache.clear(); lastZ = NaN; lastVelocity = 0 }
  return { fineRadius, observerZ, tick, beforeMovement:verifyMovement, prime, reset, contact, records: cache.records,
    stats: () => ({ current: Number.isFinite(lastZ)?(()=>{
      const s=cache.records.get(streamBlockAt(lastZ))
      return s?{key:s.key,serial:s.serial,signature:s.signature()}:null
    })():null, combinedPeak,...jobs.stats(), resident: cache.stats(), limits: { ...limits, resident: residentLimit },
      peakBuildMs, peakInstallMs, uploadedBytes, uploads, synchronousLoads, installs, pinned: [...pinned] }) }
}
