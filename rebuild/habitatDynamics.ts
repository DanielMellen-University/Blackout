import { Quaternion,Vector3 } from 'three'
import { airframeMetres,apparentMetres } from './scale'
import type { start } from './race'

export const habitatScale=24
// Set the limits in the same game metres as the HUD. The integrator
// applies habitatScale once to the mean of the two endpoint speeds.
const unit=1/apparentMetres(habitatScale)
export const habitatLaunch=10000
export const habitatCruise=10*airframeMetres*unit
export const habitatNitro=20*airframeMetres*unit
export const habitatMinimum=airframeMetres*unit
export const levelAfter=3
type Jet=ReturnType<typeof start>
const {abs,min,max,sqrt,sign}=Math
const axis=new Vector3(),nose=new Vector3(0,0,1),rotation=new Quaternion(),headingChange=new Quaternion(),target=new Vector3()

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
// Passive drag above cruise and deployed airbrakes both grow with
// dynamic pressure. Brake deployment takes 0.4 s, retraction 0.2 s.
function thrust(j:Jet,power:number,dt:number){
  const braking=power<0
  j.brake=braking?min(1,j.brake+dt/.4):max(0,j.brake-dt/.2)
  j.burning=power>0
  const ratio=j.speed/habitatCruise
  const drag=ratio*ratio
  if(braking){
    j.speed=max(habitatMinimum,j.speed-j.brake*(18+14*drag)*unit*dt)
    return
  }
  if(!j.burning&&j.speed>habitatCruise){
    j.speed=max(habitatCruise,j.speed-(6+7*drag)*unit*dt)
    return
  }
  const limit=j.burning?habitatNitro:habitatCruise
  const acceleration=j.burning?40-5*drag:14-7*drag
  j.speed=min(limit,j.speed+acceleration*(1-j.brake)*unit*dt)
}

/** Integrate body angular velocity as a single local rotation. Wing lean
 * is fixed to the commanded attitude, with no coordinated auto-bank. */
export function stepHabitat(j:Jet,turn:number,pitch:number,roll:number,power:number,dt:number){
  const inputs=j.command
  inputs.x=pressure(inputs.x,pitch,dt,.36)
  inputs.y=pressure(inputs.y,turn,dt,.36)
  inputs.z=pressure(inputs.z,roll,dt,.38)
  const speedRatio=j.speed/habitatLaunch
  // Retain authority at speed, while the radius of a full turn grows.
  const authority=min(1.22,sqrt(.48+.52*speedRatio))
  const yawRate=1.52*authority*response(inputs.y)
  j.pitchRate=1.32*authority*response(inputs.x)
  j.rollRate=1.65*response(inputs.z)
  j.steer=inputs.y
  j.bank+=j.rollRate*dt
  axis.set(-j.pitchRate,yawRate,j.rollRate)
  const rate=axis.length()
  if(rate>0){
    headingChange.copy(j.attitude).invert()
    j.attitude.multiply(rotation.setFromAxisAngle(axis.multiplyScalar(1/rate),rate*dt)).normalize()
    headingChange.premultiply(j.attitude)
    j.direction.applyQuaternion(headingChange).normalize()
  }
  target.copy(nose).applyQuaternion(j.attitude)
  j.pitch=Math.asin(min(1,max(-1,target.y)))
  if(abs(target.y)<.99999999)j.yaw=Math.atan2(target.x,target.z)
  j.hullPose.copy(j.attitude)

  thrust(j,power,dt)
}
