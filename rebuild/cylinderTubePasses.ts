import { cylinderRadius,deltaArc,wrapArc } from './cylinderCoordinates'
import { hash,ramp } from './terrainNoise'

const {abs,floor,max,min,sin,PI}=Math

/** Split and merge in wall metres. Compute once per terrain row. The
 * squared sine gives the branch the main gorge's tangent at both ends. */
export function passRow(seed:number,d:number,radius:number,arc:number,bend:number,handed:number){
  const cell=floor(d/540000)
  const random=(salt:number)=>hash(cell,salt,seed)/2**32
  const first=cell===0
  const start=first?26000:540000*cell+25000+random(201)*118000
  const length=first?238000:260000+random(202)*119000
  const t=(d-start)/length
  if(t<=0||t>=1||radius<=42000)return
  const bow=sin(PI*min(1,first?(d-start)/210000:t))**2
  const side=first?-handed:random(203)<.5?-1:1
  // At departure the high pass cuts across the inside of the S curve.
  // Further on, mix wide flooded bypasses with narrow, elevated cols.
  const high=first||random(204)<.54
  const spacing=first?38000+5000*random(205):49000+31000*random(205)+.075*max(0,radius-230000)
  // Keep the shortcut independent of late turns until past the spur.
  const straight=first?ramp(26000,90000,d)*(1-ramp(207000,264000,d)):0
  const offset=side*spacing*bow-bend*radius*straight
  const width=max(radius*.031,(high?8200:14100)+random(206)*3500)
  return {arc:wrapArc(arc+offset*cylinderRadius/radius),width,
    weight:ramp(42000,95000,radius)*ramp(0,.12,t)*ramp(0,.12,1-t),
    crest:high?3000+(17800+random(207)*3500)*bow:-2200,
    lift:high?ramp(25000,48000,abs(offset))*ramp(.25,.85,bow):0}
}

export function shapePass(row:NonNullable<ReturnType<typeof passRow>>,u:number,scale:number,
  bed:number,fold:number,cut:number){
  const distance=abs(deltaArc(u,row.arc)*scale)
  const grade=ramp(row.width,row.width*2.4,distance)
  if(grade===1)return bed
  const floor=row.crest+1400*fold+700*cut+2300*(distance/row.width)**2
  // Cut into high ground. Only lift a saddle once clear of the main bed.
  const target=min(bed,floor)+row.lift*max(0,floor-bed)
  return bed+(target-bed)*row.weight*(1-grade)
}
