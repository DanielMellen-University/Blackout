import { cylinderColumns, cylinderPace, cylinderStep } from './cylinderCoordinates'
import { cylinderLaunchClearance, type CylinderTerrain } from './cylinderTerrain'
import { hash } from './terrainNoise'

export type Departure={x:number,y:number,z:number,yaw:number}
type Land=Pick<CylinderTerrain,'aridity'|'vertex'|'waterVertex'>
// A v1 link replays a fixed search: 36 km of straight flight, dry ground
// for the first 12 km. Faster travel shortens the pilot's reaction time.
const forwardRows=Math.ceil(cylinderPace.cruise*12/cylinderStep)
const earlyRows=Math.ceil(12000/cylinderStep)

/**
 * Locate an inland meadow on the unmodified cylinder. Only the starting
 * pose changes: the sampler, physics, workers and camera still use the
 * same world. Missing a suitable site safely falls back to the coast.
 */
export function findUpland(field:Land,seed:number):Departure|undefined{
  let surveys=0
  for(let site=0;site<192;site++){
    // The low 15 bits select one of 32,768 columns. Spread the other
    // 17 over a 4,825 km axial band, well past the coastal departure.
    const word=hash(seed,site,5689)
    const i=word&(cylinderColumns-1),j=((word>>>15)-65536)*4
    const x=i*cylinderStep,z=j*cylinderStep
    // Stay outside the departure corridor and aim for rolling ground.
    if(Math.abs(z)<128000)continue
    const dry=field.aridity(x,z)
    if(dry<.23||dry>.68)continue
    const ground=field.vertex(i,j)
    if(ground<600||ground>6000||ground-field.waterVertex(i,j)<200)continue
    const a=field.vertex(i,j+64),b=field.vertex(i,j-64)
    const left=field.vertex(i-64,j),right=field.vertex(i+64,j)
    if(Math.hypot(a-b,left-right)>360)continue
    // A constant longitude follows the axis exactly in either direction.
    // Look downhill if possible, then try the other direction.
    const downhill=a<b?1:-1
    const limit=ground+cylinderLaunchClearance-350
    for(const direction of [downhill,-downhill]){
      // Reject blocked routes cheaply before walking the fine lattice.
      let clear=true
      for(let v=128;v<=forwardRows;v+=128){
        const row=j+direction*v
        const h=field.vertex(i,row),w=field.waterVertex(i,row)
        if(h>limit||w>limit||(v<earlyRows&&h-w<60)){
          clear=false
          break
        }
      }
      if(!clear)continue
      // Check the true land and water vertices on both sides of the
      // centreline. Below 6.81 km, one 9.2 m column each side still spans
      // the whole projected hull. The 350 m buffer dwarfs chord sag.
      for(let v=-4;v<=forwardRows+4&&clear;v++){
        const row=j+direction*v
        for(let u=i-1;u<=i+1;u++){
          const h=field.vertex(u,row),w=field.waterVertex(u,row)
          if(h>limit||w>limit||(v<earlyRows&&h<=w)){
            clear=false
            break
          }
        }
      }
      if(clear)return {x,y:ground+cylinderLaunchClearance,z,yaw:direction===1?0:Math.PI}
      // Bound the expensive part even if every candidate has a tiny ridge.
      if(++surveys===2)return
    }
  }
}
