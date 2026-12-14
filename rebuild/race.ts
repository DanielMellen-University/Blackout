import { Quaternion, Vector3 } from 'three'

// World +Z is the launch heading. In the rear view +X is the pilot's left.
const { max, min, hypot, exp } = Math
export const cruise = 1000, nitroMax = 3000
const acceleration = 150
const settleSeconds = 2.5
export const assistDelay = 3
const turnSpeed = .95, pitchSpeed = .91, rollSpeed = 1.75

// Reduce the square root of deflection at a constant rate on release.
// The result eases to rest in 270 ms at full stick, less for a fine tap.
// A deliberate reversal still crosses neutral quickly, without waiting for the tail.
const releaseSeconds = .27
function stick(value:number, key:number, dt:number) {
  if (!key) {
    if (!value) return 0
    const remaining = Math.sqrt(Math.abs(value)) - dt/releaseSeconds
    return remaining > 0 ? Math.sign(value) * remaining ** 2 : 0
  }
  if (key*value < 0) {
    const remaining = Math.abs(value)*.07
    if (dt < remaining) return value - Math.sign(value)*dt/.07
    dt -= remaining
    value = 0
  }
  return key*min(1, Math.abs(value)+dt/.5)
}

function ease(t:number) {
  t=min(1,max(0,t))
  return t*t*(3-2*t)
}

export function start() {
  return { x: 0, y: 138, z: 0, yaw: 0, pitch: 0, bank: 0,
    attitude: new Quaternion(), hullPose: new Quaternion(), lean: 0, releaseLean: 0, releaseAge: 0, direction: new Vector3(0,0,1),
    levelDelay: Infinity, steer: 0, pitchRate: 0, rollRate: 0, speed: cruise, impact: null as null | { point: Vector3, water: boolean }, burning: false, time: 0, state: 'flying' as 'flying' | 'impact' }
}

// One world unit is one metre. Measure straight down from the aircraft
// centre, not a wing, the camera, or a point ahead along the flight path.
// The lake surface is at y=0 even where its bed is much lower.
export function altitudeAboveSurface({x,y,z}:Pick<Vector3,'x'|'y'|'z'>, terrain:(x:number,z:number)=>number) {
  return max(0, y - max(0, terrain(x,z)))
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
      if (Math.abs(tilt) > 55*Math.PI/180 || Math.abs(p.pitch) > 1.35) {
        p.levelDelay = Infinity
      } else {
        const ease = min(1, -p.levelDelay / .65)
        p.bank -= tilt * (1 - exp(-1.55 * ease * dt))
        if (Math.abs(tilt) < .0001) p.levelDelay = Infinity
      }
    }
  }
  p.rollRate = stick(p.rollRate / rollSpeed, roll, dt) * rollSpeed
  p.bank += p.rollRate * dt
  p.pitchRate = stick(p.pitchRate / pitchSpeed, pull, dt) * pitchSpeed
  p.steer = stick(p.steer, turn, dt)
  const turnRate = p.steer * turnSpeed * min(1.25,Math.sqrt(p.speed / cruise))
  // Yaw around the jet’s own up axis. Only roll inputs and leveling tilt the wings.
  p.attitude.multiply(rotation.setFromAxisAngle(up, turnRate * dt))
    .multiply(rotation.setFromAxisAngle(nose, p.bank - oldBank))
    .multiply(rotation.setFromAxisAngle(right, -p.pitchRate * dt)).normalize()

  // Lean about the local nose, keeping the steering frame independent.
  // Both the visible wings and contact points follow this same pose.
  if (turn) {
    p.lean += (-p.steer * Math.PI / 4 - p.lean) * (1 - exp(-6 * dt))
    p.releaseLean=p.lean
    p.releaseAge=0
  } else {
    // Unwind the visual lean independently of the brief steering taper.
    // Leave a small bank for the hands-off assist. Manual roll takes
    // precedence and cancels the remaining lean without a step.
    if (roll && p.releaseLean) {
      p.releaseLean=0
    }
    if (p.releaseLean) {
      p.releaseAge+=dt
      const settle=ease(p.releaseAge/settleSeconds)
      const level=ease((p.releaseAge-assistDelay)/settleSeconds)
      p.lean=p.releaseLean*(.8*(1-settle)+.2*(1-level))
    } else {
      p.lean*=exp(-2*dt)
    }
  }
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

export function advance(p: ReturnType<typeof start>, keys: ReadonlySet<string>, seconds: number, terrain: (x:number,z:number)=>number) {
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  // Small steps keep terrain contact independent of display rate.
  // Sweep in at most two-metre steps, even through a long nitro frame.
  const sweepSpeed = min(nitroMax, max(cruise,p.speed) + (acceleration+34)*seconds)
  const count = Math.ceil(seconds * sweepSpeed/2)
  const dt = seconds / count
  const damp = (a: number, b: number, rate: number) => a + (b - a) * (1 - exp(-rate * dt))
  if (count && p.state === 'flying') {
    if (keys.has('KeyQ') || keys.has('KeyE') || keys.has('KeyA') || keys.has('KeyD')) p.levelDelay = assistDelay
  }
  for (let i = 0; i < count && p.state === 'flying'; i++) {
    const turn = axis('KeyA', 'KeyD')
    const pull = axis('KeyW', 'KeyS'), roll = axis('KeyE', 'KeyQ')
    freeStep(p, turn, pull, roll, dt)
    const power = axis('ShiftLeft', 'Space')
    const drag = 9 * p.steer ** 2 + 5 * p.pitchRate * p.pitchRate
    const loss = 34 * p.direction.y + drag
    p.burning = power > 0
    if (p.burning) {
      p.speed = min(nitroMax, p.speed + (acceleration - loss) * dt)
    } else {
      const braking = power < 0
      const target = braking ? 215 - loss : cruise - max(0,loss)
      p.speed = damp(p.speed, target, braking ? 3 : p.speed > cruise ? 1.05 : 1.65)
    }
    const vx = p.speed * p.direction.x, vy = p.speed * p.direction.y, vz = p.speed * p.direction.z
    p.x += vx * dt
    p.y += vy * dt
    p.z += vz * dt
    p.time += dt
    contact(p,terrain)
  }
}
