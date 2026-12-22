import { CatmullRomCurve3, Vector3 } from 'three'

/** Coordinates, radii and queries in this module use calibrated flight metres. */
type Station = readonly [number, number, number, number]
export type ForkPassage = 'entry' | 'brake' | 'boost' | 'cavern' | 'exit'
export const forkSeed = 219
const junction: Station = [0, 0, 5100, 190]
const reunion: Station = [690, 690, 2200, 210]
export const forkStations: Record<ForkPassage, readonly Station[]> = {
  entry: [[0,0,-400,145], [0,0,2900,145], [0,0,3850,225], junction],
  brake: [junction, [-230,40,5750,100], [-355,130,6860,54], [-320,190,7140,35],
    [-222,265,7220,32], [-118,340,7150,36], [-60,446,6780,60],
    [0,590,4900,100], [30,660,3650,125], reunion],
  boost: [junction, [620,10,5900,225], [1590,110,6170,250],
    [2560,320,5490,240], [2500,540,4170,260], [1800,660,2900,255], reunion],
  cavern: [reunion, [300,700,1580,345], [180,700,1060,195]],
  exit: [[180,700,1060,195], [180,700,600,65], [180,700,310,30],
    [180,700,50,33], [180,700,-400,165], [180,700,-1150,230]]
}
type Segment = { a:Vector3, delta:Vector3, invLength2:number, radius:number, change:number, passage:ForkPassage }
const binSize = 256, margin = 80
const key = (x:number,y:number,z:number) => x + 64*(y + 64*z)
export function createForkField() {
  const bins = new Map<number,Segment[]>()
  for (const [name,stations] of Object.entries(forkStations)) {
    const passage = name as ForkPassage
    const curve = new CatmullRomCurve3(stations.map(([x,y,z]) => new Vector3(x,y,z)))
    let a = curve.getPoint(0), radius = stations[0]![3]
    for (let i=1; i<stations.length; i++) {
      const prev=stations[i-1]!, next=stations[i]!
      const count=Math.ceil(Math.hypot(next[0]-prev[0], next[1]-prev[1], next[2]-prev[2])/30)
      for(let j=1;j<=count;j++){
        const t=j/count, b=curve.getPoint((i-1+t)/(stations.length-1))
        const endRadius=prev[3]+(next[3]-prev[3])*t
        const delta=b.clone().sub(a)
        const segment={a, delta, invLength2:1/delta.lengthSq(), radius, change:endRadius-radius, passage}
        const r=Math.max(radius,endRadius)+margin
        for(let z=Math.floor((Math.min(a.z,b.z)-r)/binSize);z<=Math.floor((Math.max(a.z,b.z)+r)/binSize);z++)
          for(let y=Math.floor((Math.min(a.y,b.y)-r)/binSize);y<=Math.floor((Math.max(a.y,b.y)+r)/binSize);y++)
            for(let x=Math.floor((Math.min(a.x,b.x)-r)/binSize);x<=Math.floor((Math.max(a.x,b.x)+r)/binSize);x++){
              const id=key(x,y,z), bucket=bins.get(id)
              if(bucket)bucket.push(segment)
              else bins.set(id,[segment])
            }
        a=b;radius=endRadius
      }
    }
  }
  // A banked rock rib spans the entry. Its curved opening leaves two
  // piers above a flat, basin-local water surface.
  function arch(x:number,y:number,z:number){
    const h=y-.19*x
    const crown=20+65*(1-(x/150)**2)
    return Math.max(Math.abs(z-3830)-38,h-crown,crown-34-h)
  }
  function water(x:number,y:number,z:number){
    return Math.max(y+105,Math.hypot(x,(z-3830)*.48)-200)
  }
  function sample(x:number,y:number,z:number,only?:ForkPassage){
    const segments=bins.get(key(Math.floor(x/binSize),Math.floor(y/binSize),Math.floor(z/binSize)))
    let air=-margin
    if(segments)for(const s of segments){
      if(only&&only!==s.passage)continue
      const dx=x-s.a.x,dy=y-s.a.y,dz=z-s.a.z
      const t=Math.min(1,Math.max(0,(dx*s.delta.x+dy*s.delta.y+dz*s.delta.z)*s.invLength2))
      const clearance=s.radius+t*s.change-Math.sqrt((dx-t*s.delta.x)**2+(dy-t*s.delta.y)**2+(dz-t*s.delta.z)**2)
      air=Math.max(air,clearance)
    }
    return Math.min(air,arch(x,y,z))
  }
  return {sample,water,bins:[...bins.keys()].map(id=>{
    const x=((id+32)%64+64)%64-32, yz=(id-x)/64
    const y=((yz+32)%64+64)%64-32
    return [x*binSize,y*binSize,(yz-y)/64*binSize] as const
  }),binSize}
}
