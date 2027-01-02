// Install before the game starts. The native monotonic clock remains private to
// the recorder even when the replay controls the simulation clock.
export function installPacedClock() {
  const monotonicNow = performance.now.bind(performance)
  let simulationMs = 0
  let callbacks = []
  const steps = []
  Object.defineProperty(performance, 'now', {value: () => simulationMs})
  window.requestAnimationFrame = callback => { callbacks.push(callback) }
  function tick(ms) {
    simulationMs += ms
    const pending = callbacks
    callbacks = []
    for (const callback of pending) callback(simulationMs)
  }
  async function advance(count) {
    for (let i = 0; i < count; i++) {
      const start = monotonicNow()
      const deadline = start + 40
      while (monotonicNow() < deadline) {
        await new Promise(resolve => setTimeout(resolve, Math.ceil(deadline - monotonicNow())))
      }
      const dispatched = monotonicNow()
      tick(40)
      steps.push({start, dispatched, simulationMs})
    }
  }
  window.flightClock = {tick, advance, steps}
}
