import { Quaternion,Vector3 } from 'three'
import type { start } from './race'

export const habitatScale=24
export const habitatCruise=10000
export const habitatNitro=15000
export const boostSeconds=5
export const levelAfter=3
type Jet=ReturnType<typeof start>
const {abs,min,max,exp,sqrt,sign}=Math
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
const follow=(from:number,to:number,rate:number,dt:number)=>to+(from-to)*exp(-rate*dt)

/** Integrate body angular velocity as a single local rotation. Wing lean
 * is fixed to the commanded attitude, with no coordinated auto-bank. */
export function stepHabitat(j:Jet,turn:number,pitch:number,roll:number,power:number,dt:number){
  const inputs=j.command
  inputs.x=pressure(inputs.x,pitch,dt,.36)
  inputs.y=pressure(inputs.y,turn,dt,.36)
  inputs.z=pressure(inputs.z,roll,dt,.38)
  const speedRatio=j.speed/habitatCruise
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

  // Thrust and braking change speed only while commanded. Let the jet
  // coast at its current speed when boost expires or either key is released.
  if(power<=0)j.boostReleased=true
  j.burning=power>0&&j.boostReleased&&j.reserve>0
  if(j.burning){
    const burn=min(dt,j.reserve)
    j.reserve=max(0,j.reserve-burn)
    j.speed=min(habitatNitro,j.speed+(1150+155*speedRatio)*burn)
    if(j.reserve<1e-9){j.reserve=0;j.boostReleased=false;j.burning=false}
  }else{
    j.reserve=min(boostSeconds,j.reserve+dt*boostSeconds/20)
    if(power<0)j.speed=follow(j.speed,890,3.2,dt)
  }
}
