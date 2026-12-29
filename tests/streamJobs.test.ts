import { expect, it } from 'vitest'
import { streamJobs } from '../rebuild/streamJobs'
import { streamBlockKey } from '../rebuild/streamBlock'
import type { StreamPacket, StreamRequest } from '../rebuild/streamPacket'
import { reportRegionalTestFile } from './helpers/regionalCiProof'

reportRegionalTestFile(import.meta.url)

it('rejects late, duplicate and failed workers, releasing slots for retries', () => {
  const deliveries: (() => void)[] = [], failures: (() => void)[] = []
  const jobs = streamJobs(219, 1, { workers: 2, active: 400, ready: 400, packet: 200 },
    (request: StreamRequest, accept, fail) => {
      const empty = new Float32Array(3)
      const packet: StreamPacket = { horizon: [], ...request, originZ: 0, key: streamBlockKey(219, request.block, 'surface', 1),
        position: empty, normal: empty.slice(), color: empty.slice(), index: new Uint16Array(3),
        water: new Uint8Array(1), buildMs: 1 }
      deliveries.push(() => accept(packet)); failures.push(fail)
      return () => {}
    })
  expect(jobs.request(0)).toBe(true)
  expect(jobs.request(0)).toBe(false)
  jobs.request(1)
  expect(jobs.request(2)).toBe(false)
  deliveries[1]!(); deliveries[1]!()
  expect(jobs.stats().readyBytes).toBe(43)
  failures[0]!()
  jobs.take(1); jobs.request(0); jobs.reset(); jobs.request(0)
  deliveries[2]!(); deliveries[0]!(); deliveries[3]!()
  expect(jobs.take(0)?.epoch).toBe(1)
  expect(jobs.stats()).toMatchObject({ activeBytes: 0, readyBytes: 0, peakActive: 400, peakReady: 43, failed: 1, stale: 3 })
})
