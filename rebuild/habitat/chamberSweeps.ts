import { hash } from '../terrainNoise'

const tau=2*Math.PI
type Sweep={start:number;length:number;ex:number;ey:number;loss:number;k:number}

// Give each boundary a known projected position. Neighboring differences
// telescope even for negative or very distant stations. Equal end values
// leave an occasional straight bay, with the starting gorge kept straight separately.
export function shortening(id:number,seed:number){
  if(id===0)return 0
  const jitter=hash(id,621,seed)%3
  return 14000*(id+(jitter-1)*.5)
}

export function chamberSweeps(id:number,seed:number,lo:number,hi:number,radius:number){
  const unit=(salt:number)=>hash(id,salt,seed)/2**32
  const loss=shortening(id+1,seed)-shortening(id,seed)
  const turns:Sweep[]=[]
  if(!loss)return turns
  // Maximum curvature = 4π sqrt(loss/length) / length. Include
  // submerged relief in the outer radius and leave the grid aprons flat.
  const minLength=(cost:number)=>Math.max(300000,18*cost,Math.pow(2*tau*(radius+14000)*Math.sqrt(cost)/.47,2/3))
  const span=hi-lo-72000,angle=tau*unit(622)
  function add(start:number,length:number,cost:number,bearing:number){
    turns.push({start,length,loss:cost,k:2*cost/length,ex:Math.cos(bearing),ey:Math.sin(bearing)})
  }
  const first=loss*(.23+.54*unit(623))
  const a=minLength(first),b=minLength(loss-first),gap=30000+90000*unit(624)
  if(a+b+gap<span&&unit(625)<.63){
    const extra=span-gap-a-b
    const left=a+extra*unit(626)
    add(lo+36000,left,first,angle)
    add(lo+36000+left+gap,span-gap-left,loss-first,angle+tau*unit(627))
  }else{
    // Occasionally spend almost the entire angular change over a short
    // section. Keep an unobstructed lead-in on both sides of the reversal.
    const fraction=unit(630)<.22?.94:.84*unit(628)
    const spare=(span-minLength(loss))*fraction
    add(lo+36000+spare*unit(629),span-spare,loss,angle)
  }
  return turns
}

// Axial speed 1-k sin²(t) integrates to exactly length-loss. Its
// complementary lateral speed returns the axis to zero offset and
// heading. Transport in the bend plane adds no roll.
export function sweepFrame(turns:Sweep[],z:number){
  let along=0
  for(const {start,length,ex,ey,k,loss} of turns){
    if(z<=start)break
    if(z>=start+length){along+=loss;continue}
    const t=tau*(z-start)/length,u=Math.cos(t),v=Math.sin(t)
    const a=2-k,b=Math.sqrt(k)
    const integral=(x:number)=>.5*(x*Math.sqrt(a+k*x*x)+a/b*Math.asinh(x*b/Math.sqrt(a)))
    return {ex,ey,offset:b*length/tau*(integral(1)-integral(u)),
      along:along+loss*(t-u*v)/tau,sinA:b*v*Math.sqrt(2-k*v*v),cosA:1-k*v*v}
  }
  return {ex:0,ey:0,offset:0,along,sinA:0,cosA:1}
}

// Integrate the offset curve ds - r dθ. Newton solves for the station
// increment even when a step straddles the beginning or end of a turn.
export function sweepTravel(turns:Sweep[],z:number,forward:number,radius:number,bearing:number){
  for(const {start,length,ex,ey,k} of turns){
    if(z+2*Math.abs(forward)<start||z-2*Math.abs(forward)>start+length)continue
    const r=radius*(ex*Math.sin(bearing)-ey*Math.cos(bearing))
    const omega=tau/length,gain=Math.sqrt(k/2)
    const phase=(d:number)=>omega*Math.max(0,Math.min(length,z-start+d))
    const initial=2*Math.asin(gain*Math.sin(phase(0)))
    let d=forward
    for(let i=0;i<4;i++){
      const t=phase(d),f=gain*Math.sin(t)
      const error=d-r*(2*Math.asin(f)-initial)-forward
      if(Math.abs(error)<1e-7)break
      const curvature=t>0&&t<tau?2*gain*omega*Math.cos(t)/Math.sqrt(1-f*f):0
      d-=error/(1-r*curvature)
    }
    return d
  }
  return forward
}
