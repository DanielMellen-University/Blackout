import { PerspectiveCamera,Vector3 } from 'three'
import { describe,expect,it } from 'vitest'
import { circumference } from '../rebuild/cylinderCoordinates'
import { createCylinderTerrain } from '../rebuild/cylinderTerrain'
import { createTubeFlight } from '../rebuild/cylinderTubeFlight'
import { createTubePreviewFrame } from '../rebuild/cylinderTubePreviewFrame'
import { createTubeProfile } from '../rebuild/cylinderTubeProfile'
import { createTubeWindow,tubeTileSpan } from '../rebuild/cylinderTubeTiles'

describe('native local-frame lens in an experimental curved tube',()=>{
  it('projects real floor and impact points through the same pose basis as the backdrop',()=>{
    for(const [seed,arc,id]of [[616,circumference-2.5,5],[43819,13000,-1]]as const){
      const profile=createTubeProfile(seed,'twist'),field=createCylinderTerrain(seed)
      const station=id*tubeTileSpan+3
      const stream=createTubeWindow(profile,field,station,{},1)
      const origin=stream.maintain(station).origin,space=createTubeFlight(profile,origin)
      const soil=stream.terrain.surface(arc,station)
      const pose={x:arc,y:soil+1750,z:station},frame=createTubePreviewFrame()
      frame.move(profile,space,stream.terrain,pose)
      expect(frame.floor(0,0)).toBeCloseTo(-1750,6)
      const out=new Vector3()
      for(const [x,z]of [[-44,7],[17,-45],[5,-8],[-.1,31],[23,19]]as const){
        const y=frame.floor(x,z)
        const surface=frame.chartAt(x,y,z,{x:0,y:0,z:0})
        expect(Math.abs(stream.terrain.agl(surface.x,surface.y,surface.z))).toBeLessThan(.001)
        frame.localPoint(surface,out)
        expect(out.distanceTo(new Vector3(x,y,z))).toBeLessThan(.001)
      }
      const stock=new PerspectiveCamera(61,16/9,.2,128000),far=new PerspectiveCamera()
      stock.position.set(-8,4,-19);stock.lookAt(0,1,6)
      frame.backdrop(stock,far)
      const probe=frame.chartAt(-8,4,-19,{x:0,y:0,z:0})
      expect(space.project(probe,out).distanceTo(far.position)).toBeLessThan(.001)
      expect(far.fov).toBe(stock.fov);expect(far.aspect).toBe(stock.aspect)
      expect(far.near).toBe(120);expect(far.far).toBe(4_682_000)
      expect(stock.far).toBe(128000)
    }
  })
  it('lowers the backdrop near plane rather than hiding terrain near contact',()=>{
    const p=createTubeProfile(616,'twist'),field=createCylinderTerrain(616),station=4.5*tubeTileSpan
    const w=createTubeWindow(p,field,station,{},1),space=createTubeFlight(p,w.maintain(station).origin)
    const x=field.launchArc,pose={x,y:w.terrain.surface(x,station)+4,z:station}
    const frame=createTubePreviewFrame(),stock=new PerspectiveCamera(),out=new PerspectiveCamera()
    frame.move(p,space,w.terrain,pose);stock.position.y=2;stock.lookAt(0,-8,0)
    frame.backdrop(stock,out)
    expect(out.near).toBeCloseTo(6*.22,7)
    expect(out.quaternion.length()).toBeCloseTo(1,7)
  })
})
