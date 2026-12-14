import { DataTexture, LinearFilter, MathUtils, RedFormat, type Vector3 } from 'three'
import { cylinderBandRadius, type CylinderGrid } from './cylinderClipmap'
import { cylinderReliefCeiling } from './cylinderTerrain'

// The fine rings end at twelve wall cells. Leave room for their moving
// origin and linear filtering at either edge of the light field.
const reach=cylinderBandRadius/2+3,side=2*reach+1
export const penumbraStart=90,penumbraEnd=1450

/** Soft ridge shadows from the existing outer terrain, not a second
 * render or a second set of elevation queries. The key light always
 * points towards positive chart Z, so we can sweep away from it once. */
export function createCylinderSun(wall:CylinderGrid){
  const bed=wall.geometry.getAttribute('bed'),position=wall.geometry.getAttribute('position')
  const half=-position.getX(0),middle=-position.getZ(0),columns=2*half
  // The last bed column repeats the first. Step across their shared
  // meridian, exactly as the cylindrical grade and lighting do.
  const data=new Uint8Array(side*side)
  const texture=new DataTexture(data,side,side,RedFormat)
  texture.minFilter=texture.magFilter=LinearFilter
  let front=new Float32Array(columns),back=new Float32Array(columns)
  function update(sun:Vector3){
    const dx=sun.x/sun.z,step=Math.floor(dx),weight=dx-step
    const drop=wall.spacing*sun.y/sun.z
    // A single summit can reach at most ceiling/drop rows. When a
    // cliff runs along the light, each neighbouring column also feeds
    // the filtered horizon. Warm up eight rows beyond that distance to
    // keep the leading fade out of the moving shadow texture.
    const rows=Math.min(middle,reach+8+Math.ceil(cylinderReliefCeiling/drop))
    front.fill(0)
    for(let j=rows;j>=-reach;j--){
      const row=(middle+j)*(columns+1)
      let a=(columns+step)%columns
      for(let i=0;i<columns;i++){
        const b=a+1===columns?0:a+1
        const shadow=front[a]!*(1-weight)+front[b]!*weight-drop
        a=b
        // Store the incoming horizon, not this cell's elevation. A peak
        // must not cast a shadow on itself or on its sunny face.
        if(j<=reach&&i>=half-reach&&i<=half+reach){
          data[(j+reach)*side+i-half+reach]=Math.round(Math.max(0,shadow)*(255/cylinderReliefCeiling))
        }
        back[i]=Math.max(shadow,bed.getX(row+i),bed.getZ(row+i))
      }
      const old=front;front=back;back=old
    }
    texture.needsUpdate=true
  }
  // The aircraft is at chart offset zero. The wall snaps down to
  // whole cells, so the four neighbours are always around its centre.
  // Match the terrain shader's bilinear filtering before the penumbra.
  function pilotVisibility(altitude:number){
    const u=-wall.offset.x/wall.spacing,v=-wall.offset.y/wall.spacing
    const i=(data.length-1)/2
    const near=MathUtils.lerp(data[i]!,data[i+1]!,u)
    const far=MathUtils.lerp(data[i+side]!,data[i+side+1]!,u)
    const horizon=MathUtils.lerp(near,far,v)*cylinderReliefCeiling/255
    return 1-.5*MathUtils.smoothstep(horizon-altitude,penumbraStart,penumbraEnd)
  }
  return {texture,scale:1/(wall.spacing*side),update,pilotVisibility,bytes:data.byteLength,dispose:()=>texture.dispose()}
}
