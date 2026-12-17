import {expect,it} from 'vitest'
import {Vector3} from 'three'
import {createHabitatProfile,tubePoint} from '../rebuild/cylinderTubeProfile'
import {createHabitatMotion} from '../rebuild/habitatMotion'
import {cylinderRadius} from '../rebuild/cylinderCoordinates'

it('keeps the entire bed inside the bend radius and clear of the handoff',()=>{
  const counts=[0,0,0]
  for(let seed=1;seed<=100;seed++){
    const profile=createHabitatProfile(seed)
    for(let i=-50;i<50;i++){
      const {lo,hi,peak,sweeps}=profile.byId(i)
      counts[sweeps.length]!++
      for(const {start,length,loss} of sweeps){
        const bend=4*Math.PI*Math.sqrt(loss/length)/length
        if(start<lo+35999||start+length>hi-35999||(peak+13500)*bend>.47)
          throw Error('Invalid sweep '+[seed,i])
      }
    }
  }
  expect(counts.every(n=>n>500)).toBe(true)
})

it('conserves metres across curved chambers, including inside and outside lines in reverse',()=>{
  const p=createHabitatProfile(34),motion=createHabitatMotion(p,()=>{})
  const position=(q:{x:number;y:number;z:number})=>new Vector3(...tubePoint(p.section(q.z),q.x/cylinderRadius,q.y))
  for(let id=-6;id<=8;id++){
    const {sweeps,hi}=p.byId(id)
    expect(new Vector3(...p.section(hi-.5).center).distanceTo(new Vector3(...p.section(hi+.5).center))).toBeCloseTo(1,6)
    for(const {start,length,ex,ey} of sweeps){
      for(const t of [0,.19,.5,.81,1])for(const side of [-1,1]){
        const z=start+t*length-100
        const x=cylinderRadius*(Math.atan2(ex*side,-ey*side)-p.twistAt(z))
        const q={x,y:4000,z},point=position(q)
        motion.move(q,0,0,240)
        expect(position(q).distanceTo(point)).toBeCloseTo(240,3)
        motion.move(q,0,0,-240)
        expect(q.z).toBeCloseTo(z,5)
      }
    }
  }
})
