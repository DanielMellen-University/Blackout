import assert from 'node:assert/strict'
import { writeFile } from 'node:fs/promises'

// Only the diagnostic flight installs this observer, before Launch. Keep
// the worker's real packet and event until the matching capture releases it.
export function observeBrakeDelivery() {
  let limit = 24
  const deferred = new Map()
  const descriptor = Object.getOwnPropertyDescriptor(Worker.prototype, 'onmessage')
  Object.defineProperty(Worker.prototype, 'onmessage', {
    ...descriptor,
    set(listener) {
      descriptor.set.call(this, function (event) {
        const packet = event.data
        if (!packet.horizon || packet.block < limit) return listener.call(this, event)
        deferred.set(packet.block, () => listener.call(this, event))
      })
    }
  })
  window.brakeDelivery = {
    pending: () => [...deferred.keys()],
    releaseThrough(block) {
      limit = block + 1
      for (const [id, deliver] of deferred) {
        if (id >= limit) continue
        deferred.delete(id)
        deliver()
      }
    }
  }
}

export async function captureBrakeDelivery(page, out) {
  const frames = []
  try {
    for (let block = 23; block <= 27; block++) {
      if (block >= 24) {
        await page.evaluate(id => window.brakeDelivery.releaseThrough(id), block)
        await page.waitForFunction(id => {
          window.tick(0)
          return window.readHandoff(id).latestReadySerial !== undefined
        }, block, {polling:50, timeout:30000})
      }
      const row = await page.evaluate(() => {
        window.resetHandoff()
        window.tick(0,true)
        const s = window.blackoutTubePreview.snapshot()
        return {position:s.worldPosition, lens:s.terrainLens, stream:s.stream,
          pending:window.brakeDelivery.pending(), proof:window.flightProof(),
          draws:[24,25,26,27].map(id=>window.readHandoff(id))}
      })
      if (frames.length) {
        assert.deepEqual(row.position, frames[0].position)
        assert.deepEqual(row.lens, frames[0].lens)
      }
      for (const slab of row.draws) {
        assert.ok(slab.coarseIndexCount > 0 && slab.draws.length > 0)
        assert.equal(slab.draws.includes(slab.coarseIndexCount), slab.block > block)
      }
      assert.equal(row.stream.synchronousLoads,0)
      frames.push({through:block,...row})
      await writeFile(out+'/brake-delivery.json',JSON.stringify(frames))
      await page.screenshot({path:out+'/through-'+block+'.png'})
    }
  } finally {
    await page.evaluate(() => window.brakeDelivery.releaseThrough(Infinity))
  }
}
