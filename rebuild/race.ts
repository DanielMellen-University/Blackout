// World +Z is down-course. In the rear view +X is the pilot's left.
const { sin, cos, abs, max, min, hypot, exp } = Math
export const radius = 57 * 1.5
export const river = (z: number) => 185 * sin((z - 475) / 680) + 39 * sin(z / 288)
export const gates = Array.from({ length: 8 }, (_, i) => {
  const z = 450 + 850 * i
  return { x: river(z), y: 138 + 61 * sin(i * 1.51), z }
})

export function bed(x: number, z: number) {
  const dx = x - river(z)
  const d = abs(dx) + 9 * sin(z / 65) + 6 * sin(x / 46 + z / 32)
  const strata = (a: number) => max(0, min(1, a))
  const side = Math.sign(dx)
  const foot = d - 205 - 53 * sin(z / 181 + side * 2) - 19 * sin(z / 59)
  const crown = 0.73 + 0.23 * cos(z / 147 + x / 180) + 0.11 * sin(x / 43 + z / 94)
  return -10 + 0.16 * min(320, d) + 77 * strata(foot / 49)
    + 145 * strata((foot - 95) / 44) * crown
    + 262 * strata((foot - 192) / 61) * crown
    + 310 * strata((d - 670) / 510) * (1 + 0.45 * sin(x / 132 + z / 247))
    + 4 * sin(x / 21 + z / 66) + 2 * cos(z / 17)
}

export function start() {
  return { x: 0, y: 138, z: 0, yaw: 0, pitch: 0, roll: 0, bank: 0,
    speed: 198, time: 0, cleared: 0, state: 'racing' as 'racing' | 'finish' | 'miss' | 'impact' }
}

export function advance(p: ReturnType<typeof start>, keys: ReadonlySet<string>, seconds: number, terrain?: (x:number,z:number)=>number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  // Small steps keep terrain contact and gate crossings independent of display rate.
  const count = Math.ceil(seconds * 120)
  const dt = seconds / count
  const damp = (a: number, b: number, rate: number) => a + (b - a) * (1 - exp(-rate * dt))
  for (let i = 0; i < count && p.state === 'racing'; i++) {
    const turn = axis('KeyA', 'KeyD')
    p.speed = damp(p.speed, 198 + 84 * axis('ShiftLeft', 'Space'), 1.7)
    p.yaw = terrain ? p.yaw + turn * .59 * dt : damp(p.yaw, turn * 0.59, 5)
    p.pitch = damp(p.pitch, axis('KeyW', 'KeyS') * 0.32, 6)
    // Free flight reverses heading immediately. Unwind the previous lean
    // faster until level, then use the usual entry and release response.
    const reversing = terrain && turn * p.bank > 0
    p.bank = damp(p.bank, -turn * 0.68, reversing ? 9 : 5)
    p.roll += axis('KeyE', 'KeyQ') * 3.5 * dt
    const forward = p.speed * cos(p.pitch)
    const gate = gates[p.cleared]!
    const slice = terrain ? dt : min(dt, (gate.z - p.z) / (forward * cos(p.yaw)))
    p.x += forward * sin(p.yaw) * slice
    p.y += p.speed * sin(p.pitch) * slice
    p.z += forward * cos(p.yaw) * slice
    p.time += slice
    if (p.y <= max(0, (terrain ?? bed)(p.x, p.z)) + 2) p.state = 'impact'
    else if (!terrain && gate.z - p.z < 1e-7) {
      if (hypot(p.x - gate.x, p.y - gate.y) > radius) p.state = 'miss'
      else if (++p.cleared === gates.length) p.state = 'finish'
      // Preserve the remainder of this frame at intermediate gates.
      if (p.state === 'racing') {
        const rest = dt - slice
        p.x += forward * sin(p.yaw) * rest
        p.y += p.speed * sin(p.pitch) * rest
        p.z += forward * cos(p.yaw) * rest
        p.time += rest
      }
    }
  }
}
