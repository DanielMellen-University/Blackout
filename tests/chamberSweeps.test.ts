import {expect,it} from 'vitest'
import {Quaternion,Vector3} from 'three'
import {createHabitatProfile,tubePoint} from '../rebuild/cylinderTubeProfile'
import {createTubeFlight} from '../rebuild/cylinderTubeFlight'
import {createHabitatMotion} from '../rebuild/habitatMotion'
import {cylinderRadius} from '../rebuild/cylinderCoordinates'

it('keeps the entire bed inside the bend radius and clear of the handoff',()=>{
  let shortest=Infinity,longest=0,extended=0,wideTurn=0
  const counts=[0,0,0]
  for(let seed=1;seed<=100;seed++){
    const profile=createHabitatProfile(seed)
    for(let i=-50;i<50;i++){
      const {lo,hi,peak,sweeps,length:span,a}=profile.byId(i)
      shortest=Math.min(shortest,span)
      longest=Math.max(longest,span)
      if(a.leg*4>720000)extended++
      counts[sweeps.length]!++
      for(const {start,length,loss} of sweeps){
        if(peak>300000&&2*Math.sqrt(loss/length)>.18)wideTurn++
        const bend=4*Math.PI*Math.sqrt(loss/length)/length
        if(start<lo+35999||start+length>hi-35999||(peak+13500)*bend>.47)
          throw Error('Invalid sweep '+[seed,i])
      }
    }
  }
  expect(shortest).toBeLessThan(2700000)
  expect(longest).toBeGreaterThan(6500000)
  expect(extended).toBeGreaterThan(500)
  expect(wideTurn).toBeGreaterThan(50)
  expect(counts.every(n=>n>500)).toBe(true)
})

it('conserves metres across curved chambers, including inside and outside lines in reverse',()=>{
  const p=createHabitatProfile(34),local=createTubeFlight(p,[0,0,0]),motion=createHabitatMotion(p,local)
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
        const back=point.clone().sub(position(q)).applyQuaternion(local.orientation(q,new Quaternion()).invert())
        motion.move(q,back.x,back.y,back.z)
        expect(q.z).toBeCloseTo(z,5)
      }
    }
  }
})
