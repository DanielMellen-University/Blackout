import { Quaternion,Vector3 } from 'three'
import type { start } from './race'

export const habitatScale=24
export const habitatCruise=3000
export const boostSeconds=5
export const levelAfter=3
type Jet=ReturnType<typeof start>
const {abs,min,max,exp,sqrt,sign}=Math
const axis=new Vector3(),nose=new Vector3(0,0,1),rotation=new Quaternion(),target=new Vector3()

// A key winds up command pressure. Braking through neutral is much faster
// than winding up, so a correction doesn't have to fight the last turn.
function pressure(value:number,key:number,dt:number,attack:number){
  // Bleed off full deflection over 300 ms. Light taps settle sooner.
  if(!key)return sign(value)*max(0,sqrt(abs(value))-dt/.30)**2
  if(value*key<0){
    const braking=abs(value)*.045
    if(dt<braking)return value+key*dt/.045
    dt-=braking
    value=0
  }
  return key*min(1,abs(value)+dt/attack)
}
const response=(x:number)=>x*(.38+.62*abs(x))
const follow=(from:number,to:number,rate:number,dt:number)=>to+(from-to)*exp(-rate*dt)

/** Integrate body angular velocity as a single local rotation. Wing lean
 * represents the lateral load. Manual roll rotates the control frame. */
export function stepHabitat(j:Jet,turn:number,pitch:number,roll:number,power:number,dt:number,gravity:number){
  const guidance=abs(j.tunnel),manual=1-guidance
  // Release accumulated stick pressure in the tunnel. Holding a key
  // through the exit winds it up again as authority returns.
  if(guidance===1)turn=pitch=roll=0
  const inputs=j.command
  inputs.x=pressure(inputs.x,pitch,dt,.36)
  inputs.y=pressure(inputs.y,turn,dt,.36)
  inputs.z=pressure(inputs.z,roll,dt,.38)
  const speedRatio=j.speed/habitatCruise
  // Retain authority at speed, while the radius of a full turn grows.
  const authority=min(1.22,sqrt(.48+.52*speedRatio))
  const yawRate=manual*1.52*authority*response(inputs.y)
  j.pitchRate=manual*1.32*authority*response(inputs.x)
  j.rollRate=manual*1.65*response(inputs.z)
  j.steer=manual*inputs.y
  if(turn||roll)j.levelDelay=levelAfter
  else if(!guidance&&Number.isFinite(j.levelDelay)){
    j.levelDelay-=dt
    if(j.levelDelay<=0){
      const {x,y,z,w}=j.attitude
      const tilt=Math.atan2(2*(x*y+w*z),1-2*(x*x+z*z))
      if(abs(j.pitch)>1.35||abs(tilt)>.96||abs(tilt)<.0001)j.levelDelay=Infinity
      else j.rollRate-=tilt*2*min(1,-j.levelDelay/.35)
    }
  }
  j.bank+=j.rollRate*dt
  axis.set(-j.pitchRate,yawRate,j.rollRate)
  const rate=axis.length()
  if(rate>0)j.attitude.multiply(rotation.setFromAxisAngle(axis.multiplyScalar(1/rate),rate*dt)).normalize()
  target.copy(nose).applyQuaternion(j.attitude)
  if(guidance){
    // Shortest swing from the current nose, without imposing a new roll.
    rotation.setFromUnitVectors(target,j.route).multiply(j.attitude)
    const angle=j.attitude.angleTo(rotation)
    j.attitude.rotateTowards(rotation,guidance*min(1.85,angle*9)*dt)
    target.copy(nose).applyQuaternion(j.attitude)
  }
  j.pitch=Math.asin(min(1,max(-1,target.y)))
  if(abs(target.y)<.99999999)j.yaw=Math.atan2(target.x,target.z)
  const load=yawRate*yawRate+j.pitchRate*j.pitchRate
  j.lean=follow(j.lean,-.83*Math.tanh(yawRate*.56),roll?10:6,dt)
  j.hullPose.copy(j.attitude).multiply(rotation.setFromAxisAngle(nose,j.lean))

  // Velocity turns toward the nose. A high-speed pull carries a little
  // more momentum, but releasing a short tap settles within a few frames.
  // Leave a small untrimmed load even at cruise. Bank tilts lift off the local
  // vertical and braking reduces it with dynamic pressure. Retain sink
  // velocity through the recovery instead of changing pitch for the pilot.
  const q=j.hullPose
  const lift=.915*(1-2*(q.x*q.x+q.z*q.z))*min(1,speedRatio**2)
  const sinkDamping=1.3+max(0,lift)
  j.sink=follow(j.sink,gravity*(1-lift)/sinkDamping,sinkDamping,dt)
  // Only climbing or diving under pilot power changes the speed trim.
  const climb=target.y
  target.y-=j.sink/(habitatScale*j.speed)
  // The guide can arrest a drift before the nose catches up at boost.
  // Translation still uses the ordinary speed, swept hull and bend metric.
  if(guidance)target.lerp(j.route,guidance)
  j.direction.lerp(target.normalize(),1-exp(-dt*38/authority)).normalize()
  if(power<=0)j.boostReleased=true
  j.burning=power>0&&j.boostReleased&&j.reserve>0
  const resistance=16*load+gravity*climb/habitatScale
  if(j.burning){
    const burn=min(dt,j.reserve)
    j.reserve=max(0,j.reserve-burn)
    j.speed+=(1150+155*speedRatio-resistance)*burn
    if(j.reserve<1e-9){j.reserve=0;j.boostReleased=false;j.burning=false}
  }else{
    j.reserve=min(boostSeconds,j.reserve+dt*boostSeconds/20)
    const braking=power<0
    const trim=braking?890:habitatCruise
    const damping=braking?3.2:j.speed>trim ? .86 : 1.65
    j.speed=follow(j.speed,max(650,trim-resistance/damping),damping,dt)
  }
}
