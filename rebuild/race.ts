import { Quaternion, Vector3 } from 'three'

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

export const cruise = 1000, nitroSeconds = 7.5
const acceleration = 150

export function start(free=false) {
  return { x: 0, y: 138, z: 0, yaw: 0, pitch: 0, roll: 0, bank: 0,
    attitude: new Quaternion(), hullPose: new Quaternion(), lean: 0, direction: new Vector3(0,0,1),
    levelDelay: Infinity, steer: 0, pitchRate: 0, rollRate: 0, speed: free ? cruise : 198, impact: null as null | { point: Vector3, water: boolean }, charge: 1, burning: false, depleted: false, time: 0, cleared: 0, state: 'racing' as 'racing' | 'finish' | 'miss' | 'impact' }
}

const up = new Vector3(0,1,0), right = new Vector3(1,0,0), nose = new Vector3(0,0,1)
const rotation = new Quaternion(), aim = new Vector3()

// In free flight the nose can pass through vertical. Keep attitude in
// local axes so a pull while rolled follows the wings through the turn.
function freeStep(p: ReturnType<typeof start>, turn:number, pull:number, roll:number, dt:number) {
  const oldBank = p.bank
  // Steering and manual roll both restart the hands-off delay.
  // Measure actual wing tilt against the horizon, even after a loop.
  if (Number.isFinite(p.levelDelay) && !turn && !roll) {
    p.levelDelay -= dt
    if (p.levelDelay < 0) {
      const { x,y,z,w } = p.attitude
      const tilt = Math.atan2(2*(x*y+w*z), 1-2*(x*x+z*z))
      if (Math.abs(tilt) > 35*Math.PI/180 || Math.abs(p.pitch) > 1.35) {
        p.levelDelay = Infinity
      } else {
        const ease = min(1, -p.levelDelay / .65)
        p.bank -= tilt * (1 - exp(-1.55 * ease * dt))
        if (Math.abs(tilt) < .0001) p.levelDelay = Infinity
      }
    }
  }
  p.rollRate += (roll * 3.5 - p.rollRate) * (1 - exp(-(roll ? 12 : 23) * dt))
  p.bank += p.rollRate * dt
  p.pitchRate += (pull * 1.82 - p.pitchRate) * (1 - exp(-(pull ? 20 : 26) * dt))
  const response = !turn ? 25 : turn * p.steer < 0 ? 13 : 17
  p.steer += (turn - p.steer) * (1 - exp(-response * dt))
  const turnRate = p.steer * 1.9 * min(1.25,Math.sqrt(p.speed / cruise))
  // Yaw around the jet’s own up axis. Only roll inputs and leveling tilt the wings.
  p.attitude.multiply(rotation.setFromAxisAngle(up, turnRate * dt))
    .multiply(rotation.setFromAxisAngle(nose, p.bank - oldBank))
    .multiply(rotation.setFromAxisAngle(right, -p.pitchRate * dt)).normalize()

  // Lean about the local nose, keeping the steering frame independent.
  // Both the visible wings and contact points follow this same pose.
  p.lean += (-p.steer * Math.PI / 12 - p.lean) * (1 - exp(-6 * dt))
  p.hullPose.copy(p.attitude).multiply(rotation.setFromAxisAngle(nose,p.lean))

  // Momentum follows the nose with a short lag, including on reversal.
  aim.copy(nose).applyQuaternion(p.attitude)
  p.direction.lerp(aim, 1 - exp(-15 * dt)).normalize()
  if (hypot(aim.x,aim.z) > .0001) p.yaw = Math.atan2(aim.x,aim.z)
  p.pitch = Math.asin(max(-1,min(1,aim.y)))
}

// Local hull samples follow the visible aircraft, never its exhaust.
const hull = [
  [0,0,0,1.12], [0,0,3,.81], [0,0,5.4,.46], [0,0,7.42,.18],
  [0,0,-3,.99], [0,0,-5.65,.78], [0,1.12,1.4,.58],
  ...[-1,1].flatMap(side=>[
    [side*2,0,-1,.45], [side*4.3,-.12,-2,.2], [side*6.35,-.1,-2.85,.14],
    [side*3.85,-.4,-5.85,.15], [side*2.67,2.35,-5.3,.15]
  ])
].map(([x,y,z,r])=>({offset:new Vector3(x,y,z), radius:r!}))
const sample = new Vector3()
function contact(p:ReturnType<typeof start>, terrain:(x:number,z:number)=>number){
  for (const {offset,radius} of hull) {
    sample.copy(offset).applyQuaternion(p.hullPose)
    const x=p.x+sample.x, z=p.z+sample.z, h=terrain(x,z)
    if (p.y+sample.y-radius<=max(0,h)) {
      p.impact={point:new Vector3(x,max(0,h),z),water:h<=0}
      p.state='impact'
      p.burning=false
      return
    }
  }
}

export function advance(p: ReturnType<typeof start>, keys: ReadonlySet<string>, seconds: number, terrain?: (x:number,z:number)=>number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  // Small steps keep terrain contact and gate crossings independent of display rate.
  // Sweep in at most two-metre steps, even through a long nitro frame.
  const sweepSpeed = max(cruise,p.speed) + (acceleration+34)*min(seconds,nitroSeconds)
  const count = Math.ceil(seconds * (terrain ? sweepSpeed/2 : 120))
  const dt = seconds / count
  const damp = (a: number, b: number, rate: number) => a + (b - a) * (1 - exp(-rate * dt))
  if (terrain && count && p.state === 'racing') {
    if (keys.has('KeyQ') || keys.has('KeyE') || keys.has('KeyA') || keys.has('KeyD')) p.levelDelay = 5
  }
  for (let i = 0; i < count && p.state === 'racing'; i++) {
    const turn = axis('KeyA', 'KeyD')
    const pull = axis('KeyW', 'KeyS'), roll = axis('KeyE', 'KeyQ')
    if (terrain) {
      freeStep(p, turn, pull, roll, dt)
    } else {
      // Course assist returns the nose to the route on release.
      p.yaw = damp(p.yaw, turn * .59, 5)
      p.pitch = damp(p.pitch, pull * .32, 6)
      p.bank = damp(p.bank, -turn * .68, 5)
      p.rollRate = damp(p.rollRate, roll * 3.5, roll ? 12 : 23)
      p.roll += p.rollRate * dt
      p.direction.set(cos(p.pitch)*sin(p.yaw), sin(p.pitch), cos(p.pitch)*cos(p.yaw))
    }
    const power = axis('ShiftLeft', 'Space')
    const drag = 9 * (terrain ? p.steer ** 2 : p.bank ** 2) + 5 * p.pitchRate * p.pitchRate
    const loss = 34 * p.direction.y + drag
    if (terrain) {
      // Exhaustion requires a fresh press, so holding Shift cannot pulse boost.
      if (!keys.has('ShiftLeft')) p.depleted = false
      p.burning = power > 0 && !p.depleted && p.charge > 0
      p.charge = min(1, p.charge + (p.burning ? -dt/nitroSeconds : dt/20))
      if (p.charge < 1e-10) {
        p.charge = 0
        p.depleted = true
      }
      if (p.burning) {
        // Add thrust throughout the burn, regardless of entry speed.
        p.speed += (acceleration - loss) * dt
      } else {
        const braking = power < 0
        const target = braking ? 215 - loss : cruise - max(0,loss)
        p.speed = damp(p.speed, target, braking ? 3 : p.speed > cruise ? 1.05 : 1.65)
      }
      if (p.depleted) p.burning = false
    } else {
      p.speed = damp(p.speed, 198 + 84 * power - loss, power ? 1.7 : 1.05)
    }
    const vx = p.speed * p.direction.x, vy = p.speed * p.direction.y, vz = p.speed * p.direction.z
    const gate = gates[p.cleared]!
    const slice = terrain ? dt : min(dt, (gate.z - p.z) / vz)
    p.x += vx * slice
    p.y += vy * slice
    p.z += vz * slice
    p.time += slice
    if (terrain) contact(p,terrain)
    else if (p.y <= max(0, bed(p.x, p.z)) + 2) p.state = 'impact'
    else if (gate.z - p.z < 1e-7) {
      if (hypot(p.x - gate.x, p.y - gate.y) > radius) p.state = 'miss'
      else if (++p.cleared === gates.length) p.state = 'finish'
      // Preserve the remainder of this frame at intermediate gates.
      if (p.state === 'racing') {
        const rest = dt - slice
        p.x += vx * rest
        p.y += vy * rest
        p.z += vz * rest
        p.time += rest
      }
    }
  }
}
