import { cylinderFlight, cylinderLaunchYaw, cylinderRadius, wrapArc } from './cylinderCoordinates'
import type { CylinderTerrain } from './cylinderTerrain'
import { advance } from './race'
import { cylinderPilot, inletLaunch, type CylinderLaunchSite, type LaunchKind } from './cylinderLaunchPose'
import { hash } from './terrainNoise'

const datum=235,seconds=10,precision=.08
const forward=[180,700,1650,2850,4200,5800,7200,8550,10150]
const eyes=[0,1050,2400,4100,6100,8300,9900]
const yaws=[0,.29,-.29,.60,-.60,Math.PI,Math.PI+.33,Math.PI-.33]
const inlandAhead=[-21500,-13700,-6900,-1900,2800,9100,16000,22800,30600]
const inlandAcross=[-28300,-21800,-16100,-11500,-7900,-5600,5600,7900,11500,16100,21800,28300]
const shoreAhead=[-2700,950,3150,6650,9900,13300,18000]
const shoreAcross=[-8600,-7000,-5650,-4500,-3450,-2580,-1800,-1110,-470,470,1110,1800,2580,3450,4500,5650,7000,8600]

export function requestedLaunchKind(seed:number):LaunchKind {
  return (['inlet','shore','inland'] as const)[hash(seed,11,743)%3]!
}

type Gate='straight'|'left'|'right'|'dip'
const tests:readonly Gate[]=['straight','left','right','dip']
const blank=new Set<string>(),sway={left:new Set(['KeyA']),right:new Set(['KeyD']),dip:new Set(['KeyS'])}
// Exactly the production radial transport and swept hull. A gentle
// .08-second tap early in the run cannot put a selected route into rock.
export function clearanceTest(field:CylinderTerrain,site:CylinderLaunchSite,probe:Gate='straight'){
  const p=cylinderPilot(field,site)
  let lowest=field.terrain.agl(p.x,p.y,p.z)
  for(let i=0;i<seconds/precision&&!p.impact;i++){
    advance(p,i===11&&probe!=='straight'?sway[probe]:blank,precision,field.terrain,cylinderFlight)
    lowest=Math.min(lowest,field.terrain.agl(p.x,p.y,p.z))
  }
  return {lowest,impact:!!p.impact}
}

function shape(field:CylinderTerrain,kind:'shore'|'inland',arc:number,z:number,y:number,yaw:number) {
  const {terrain}=field,rate=cylinderRadius/(cylinderRadius-y),s=Math.sin(yaw),c=Math.cos(yaw)
  const x=s*rate,u=c*rate
  for(const d of forward){
    const px=arc+x*d,pz=z+c*d
    const clearance=y-terrain.surface(px,pz)
    if(clearance<132||clearance>1750||terrain.isWater(px,pz))return false
    for(const sign of [-1,1]){
      const w=sign*(d*.042+118)
      if(y-terrain.surface(px+u*w,pz-s*w)<117)return false
    }
  }
  if(kind==='inland'){
    let wet=0
    for(const d of eyes)for(const side of [-3550,-1580,-640,640,1580,3550]){
      if(terrain.isWater(arc+x*d+u*side,z+c*d-s*side)&&++wet>1)return false
    }
    return true
  }
  const wetNow=(side:number)=>terrain.isWater(arc+u*side,z-s*side)||terrain.isWater(arc+1.7*u*side,z-1.7*s*side)
  if(!wetNow(-925)&&!wetNow(925))return false
  let left=0,right=0
  for(const d of eyes){
    const px=arc+x*d,pz=z+c*d
    for(const q of [460,940,1650]){
      if(terrain.isWater(px-u*q,pz+s*q))left++
      if(terrain.isWater(px+u*q,pz-s*q))right++
    }
  }
  // Land stays ahead and on one side; the other side looks out onto
  // water most of the way down the start, not straight into the bay.
  return Math.max(left,right)>=12&&Math.min(left,right)<=5
}

function verified(field:CylinderTerrain,site:CylinderLaunchSite){
  return tests.every(probe=>{
    const result=clearanceTest(field,site,probe)
    return !result.impact&&result.lowest>=90
  })
}
function protectedInlet(field:CylinderTerrain,site:CylinderLaunchSite){
  // The historical position and yaw still open the inlet. In this
  // version only, lift starts whose usual margin is too short.
  if(verified(field,site))return site
  for(const pad of [120,240,420]){
    const higher={...site,y:site.y+pad}
    if(verified(field,higher))return higher
  }
  return site
}
export function variedCylinderLaunch(seed:number,field:CylinderTerrain):CylinderLaunchSite{
  const kind=requestedLaunchKind(seed),old=inletLaunch(field)
  if(kind==='inlet')return protectedInlet(field,old)
  const s=Math.sin(cylinderLaunchYaw),c=Math.cos(cylinderLaunchYaw)
  const ahead=kind==='shore'?shoreAhead:inlandAhead,across=kind==='shore'?shoreAcross:inlandAcross
  const count=ahead.length*across.length,roll=hash(seed,17,467)%count
  let swept=0
  for(let i=0;i<count;i++){
    const n=(roll+i)%count,
      a=ahead[n%ahead.length]!,w=across[Math.floor(n/ahead.length)]!
    const arc=wrapArc(old.arc+s*a+c*w),z=c*a-s*w
    const floor=field.terrain.surface(arc,z)
    if(floor<17||floor>4600||field.terrain.isWater(arc,z))continue
    const y=floor+datum
    const take=hash(seed,i,827)%yaws.length
    for(let j=0;j<yaws.length;j++){
      const yaw=cylinderLaunchYaw+yaws[(take+j)%yaws.length]!
      if(!shape(field,kind,arc,z,y,yaw))continue
      const site:CylinderLaunchSite={kind,arc,z,y,yaw}
      if(verified(field,site))return site
      if(++swept>=4)return protectedInlet(field,old)
    }
  }
  return protectedInlet(field,old)
}
