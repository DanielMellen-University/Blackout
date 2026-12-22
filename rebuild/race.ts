import { lengthScale } from './scale'
import { Quaternion, Vector3 } from 'three'
import { levelAfter,stepHabitat } from './habitatDynamics'
import type { TerrainQuery } from './terrainQuery'

// World +Z is the launch heading. In the rear view +X is the pilot's left.
const { max, min, hypot, exp } = Math
export const cruise = 1000, nitroMax = 3000
const acceleration = 150
const settleSeconds = 2.5
export const assistDelay = levelAfter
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

export function start(launchSpeed=cruise) {
  return { x: 0, y: 138, z: 0, yaw: 0, pitch: 0, bank: 0,
    attitude: new Quaternion(), hullPose: new Quaternion(), lean: 0, releaseLean: 0, releaseAge: 0, direction: new Vector3(0,0,1),
    inGrid:false,
    command:new Vector3(), brake:0,
    levelDelay: Infinity, steer: 0, pitchRate: 0, rollRate: 0, speed: launchSpeed, impact: null as null | { point: Vector3, water: boolean, sample?:number, face?:number }, burning: false, time: 0, state: 'flying' as 'flying' | 'impact' }
}

const up = new Vector3(0,1,0), right = new Vector3(1,0,0), nose = new Vector3(0,0,1)
const rotation = new Quaternion(), aim = new Vector3()

// In free flight the nose can pass through vertical. Keep attitude in
// local axes so a pull while rolled follows the wings through the turn.
function freeStep(p: ReturnType<typeof start>, turn:number, pull:number, roll:number, dt:number, cruiseSpeed:number) {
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
  const turnRate = p.steer * turnSpeed * min(1.25,Math.sqrt(p.speed / cruiseSpeed))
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
].map(([x,y,z,r])=>({offset:new Vector3(x,y,z!*lengthScale), radius:r!}))
// Bound every rotated sphere, including its radius, for a broad phase.
const hullReach=Math.max(...hull.map(({offset,radius})=>offset.length()+radius))
// One allocation-free batch per sweep step, checked in the original hull order.
export interface FlightPace {cruise:number,nitroMax:number,rampSeconds:number}
type ChartPoint={x:number;y:number;z:number}
export interface FlightSpace {
  /** Cartesian worlds can sweep the rendered surface over the complete substep. */
  sweepSphere?(from:Vector3,to:Vector3,radius:number):{fraction:number,point:Vector3,water:boolean,face?:number}|null
  model?:'habitat'
  pace?:FlightPace
  /** World translation per simulated metre at the indicated airspeed. */
  travelScale?:1|4|8|24
  inGrid?(station:number):boolean
  /** Rotation from the current local chart axes to inertial world axes. */
  frameAt?(p:ChartPoint,out:Quaternion):Quaternion
  /** Position in a fixed terrain frame, independent of the render origin. */
  project?(p:ChartPoint,out:Vector3):Vector3
  move(p:{x:number,y:number,z:number},x:number,y:number,z:number):void
  offset(p:{x:number,y:number,z:number},point:Vector3):void
}

const sample = new Vector3()
const xz = new Float64Array(2*hull.length)
const bottoms = new Float64Array(hull.length)
const surfaces = new Float64Array(hull.length)
const fromFrame=new Quaternion(),toLocal=new Quaternion(),contactFrame=new Quaternion()
function contact(p:ReturnType<typeof start>, terrain:TerrainQuery, space?:FlightSpace,
  frameFrom?:Quaternion, startHull?:Quaternion){
  if(terrain.clearsHull?.(p.x,p.y,p.z,hullReach))return
  const pose=frameFrom&&startHull&&space?.frameAt
    ?space.frameAt(p,contactFrame).invert().multiply(frameFrom).multiply(startHull):p.hullPose
  for (let i=0; i<hull.length; i++) {
    const {offset,radius}=hull[i]!
    sample.copy(offset).applyQuaternion(pose)
    if(space)space.offset(p,sample)
    else {sample.x+=p.x;sample.y+=p.y;sample.z+=p.z}
    xz[2*i]=sample.x
    xz[2*i+1]=sample.z
    bottoms[i]=sample.y-radius
  }
  terrain.sampleMany(xz,surfaces)
  for (let i=0; i<hull.length; i++) {
    const h=surfaces[i]!
    if (bottoms[i]!<=h) {
      const x=xz[2*i]!, z=xz[2*i+1]!
      p.impact={point:new Vector3(x,h,z),water:terrain.isWater(x,z)}
      p.state='impact'
      p.burning=false
      return
    }
  }
}

const beforePose=new Quaternion(),sweepFrom=new Vector3(),sweepTo=new Vector3()
function flyCartesianStep(p:ReturnType<typeof start>,space:FlightSpace,terrain:TerrainQuery,distance:number){
  let fraction=1
  if(!terrain.clearsHull?.(p.x,p.y,p.z,distance+hullReach)){
    for(let sample=0;sample<hull.length;sample++){
      const {offset,radius}=hull[sample]!
      sweepFrom.copy(offset).applyQuaternion(beforePose).add(p)
      sweepTo.copy(offset).applyQuaternion(p.hullPose).add(p).addScaledVector(p.direction,distance)
      const hit=space.sweepSphere!(sweepFrom,sweepTo,radius)
      if(hit&&hit.fraction<=fraction){
        fraction=hit.fraction;p.impact={point:hit.point,water:hit.water,face:hit.face,sample}
        p.state='impact';p.burning=false
      }
    }
  }
  space.move(p,p.direction.x*distance*fraction,p.direction.y*distance*fraction,p.direction.z*distance*fraction)
  return fraction
}

// In clear air a single bounded arc replaces dozens of tiny projections.
// Near terrain, check the same arc at intervals of at most two metres.
function flyHabitat(p:ReturnType<typeof start>,seconds:number,terrain:TerrainQuery,space:FlightSpace,
  turn:number,pitch:number,roll:number,power:number,record:()=>void){
  const count=Math.ceil(seconds*480),dt=seconds/count
  for(let i=0;i<count&&p.state==='flying';i++){
    const before=p.speed
    p.inGrid=space.inGrid?.(p.z)??false
    if(space.sweepSphere)beforePose.copy(p.hullPose)
    stepHabitat(p,turn,pitch,roll,power,dt)
    const distance=.5*(before+p.speed)*dt*space.travelScale!
    if(space.sweepSphere){
      p.time+=dt*flyCartesianStep(p,space,terrain,distance)
      record()
      continue
    }
    const {x,y,z}=p
    const frameFrom=space.frameAt?.(p,fromFrame)
    // At full boost a step can span several thousand world units.
    // A tile seam can invalidate a large clearance test in open air.
    // Skip only proven clear portions, keeping the original two-unit
    // contact samples and projecting every endpoint from the same pose.
    const n=Math.max(1,Math.ceil(distance/2))
    for(let k=0;k<n;){
      let span=n-k
      let clear=terrain.clearsHull?.(p.x,p.y,p.z,hullReach+distance*span/n+.1)
      while(!clear&&span>16){
        span=Math.floor(span/2)
        clear=terrain.clearsHull?.(p.x,p.y,p.z,hullReach+distance*span/n+.1)
      }
      k+=clear?span:1
      const length=distance*k/n
      p.x=x;p.y=y;p.z=z
      space.move(p,p.direction.x*length,p.direction.y*length,p.direction.z*length)
      if(!clear)contact(p,terrain,space,frameFrom,p.hullPose)
      if(p.impact){p.time+=dt*k/n;break}
    }
    record()
    if(frameFrom&&space.frameAt){
      // Keeping the same *local* clockwork quaternion rotates the
      // aircraft with the shell. Carry all physical axes into the new
      // local frame instead; their world-space values are unchanged.
      space.frameAt(p,toLocal).invert().multiply(frameFrom)
      p.attitude.premultiply(toLocal).normalize()
      p.hullPose.premultiply(toLocal).normalize()
      p.direction.applyQuaternion(toLocal).normalize()
      aim.copy(nose).applyQuaternion(p.attitude)
      p.pitch=Math.asin(min(1,max(-1,aim.y)))
      if(Math.abs(aim.y)<.99999999)p.yaw=Math.atan2(aim.x,aim.z)
    }
    if(p.impact)return
    p.time+=dt
  }
}

export function advance(p: ReturnType<typeof start>, keys: ReadonlySet<string>, seconds: number, terrain: TerrainQuery, space?:FlightSpace) {
  // Sum completed steps in one terrain frame. Contact probes inside a
  // habitat step all start at its origin, so record only the final pose.
  const position=(out:Vector3)=>space?.project?.(p,out)??out.set(p.x,p.y,p.z)
  const previous=position(new Vector3()),current=new Vector3()
  let distance=0
  function record(){
    distance+=previous.distanceTo(position(current))
    previous.copy(current)
  }
  const axis = (a: string, b: string) => Number(keys.has(a)) - Number(keys.has(b))
  if(space?.model==='habitat'){
    flyHabitat(p,seconds,terrain,space,
      axis('KeyA','KeyD'),axis('KeyW','KeyS'),axis('KeyE','KeyQ'),keys.has('Space')?-1:Number(keys.has('ShiftLeft')),record)
    return distance
  }
  // Small steps keep terrain contact independent of display rate.
  // Sweep in at most two-metre steps, even through a long nitro frame.
  const pace=space?.pace
  const cruiseSpeed=pace?.cruise??cruise, speedCap=pace?.nitroMax??nitroMax
  // The quick ramp has the greatest acceleration at the start of a
  // boost from low speed. Use a bound, not the previous frame's speed.
  const maxAcceleration=pace?2*Math.sqrt(speedCap*(speedCap-cruiseSpeed))/pace.rampSeconds:acceleration+34
  const sweepSpeed = min(speedCap, max(cruiseSpeed,p.speed) + maxAcceleration*seconds)
  const count = Math.ceil(seconds * sweepSpeed/2)
  const dt = seconds / count
  const travelScale=space?.travelScale??1
  const damp = (a: number, b: number, rate: number) => a + (b - a) * (1 - exp(-rate * dt))
  if (count && p.state === 'flying') {
    if (keys.has('KeyQ') || keys.has('KeyE') || keys.has('KeyA') || keys.has('KeyD')) p.levelDelay = assistDelay
  }
  for (let i = 0; i < count && p.state === 'flying'; i++) {
    const turn = axis('KeyA', 'KeyD')
    const pull = axis('KeyW', 'KeyS'), roll = axis('KeyE', 'KeyQ')
    freeStep(p, turn, pull, roll, dt,cruiseSpeed)
    const power = axis('ShiftLeft', 'Space')
    const drag = 9 * p.steer ** 2 + 5 * p.pitchRate * p.pitchRate
    const loss = 34 * p.direction.y + drag
    p.burning = power > 0
    const braking=power<0
    if(pace&&(p.burning||!braking&&p.speed>cruiseSpeed)){
      // Ease toward the new speed without a snap, reaching the usual
      // full boost/cruise span in about one second in either direction.
      const target=p.burning?speedCap:cruiseSpeed-max(0,loss)
      const delta=p.speed-target
      const step=dt*Math.sqrt(speedCap-cruiseSpeed)/pace.rampSeconds
      const remaining=max(0,Math.sqrt(Math.abs(delta))-step)
      p.speed=min(speedCap,target+Math.sign(delta)*remaining*remaining)
    }else if(p.burning){
      p.speed=min(speedCap,p.speed+(acceleration-loss)*dt)
    }else{
      const target=braking?215-loss:cruiseSpeed-max(0,loss)
      p.speed=damp(p.speed,target,braking?3:p.speed>cruiseSpeed?1.05:1.65)
    }
    const vx = p.speed * p.direction.x, vy = p.speed * p.direction.y, vz = p.speed * p.direction.z
    if(space&&travelScale>1){
      const x=vx*dt,y=vy*dt,z=vz*dt
      // Keep each 2 m contact interval and the original controller
      // timestep. Do not advance fuel, pitch or banking an extra time.
      // The L1 path length also covers the tiny local radial transport.
      const reach=hullReach+travelScale*(Math.abs(x)+Math.abs(y)+Math.abs(z))+.04
      const clear=terrain.clearsHull?.(p.x,p.y,p.z,reach)
      for(let slice=1;slice<=travelScale;slice++){
        space.move(p,x,y,z)
        record()
        if(!clear)contact(p,terrain,space)
        if(p.impact){p.time+=dt*slice/travelScale;return distance}
      }
      p.time+=dt
    }else{
      if(space)space.move(p,vx*dt,vy*dt,vz*dt)
      else {p.x+=vx*dt;p.y+=vy*dt;p.z+=vz*dt}
      record()
      p.time+=dt
      contact(p,terrain,space)
    }
  }
  return distance
}
