import {expect,it,describe} from 'vitest'
import {cylinderPilot,inletLaunch} from '../rebuild/cylinderLaunchPose'
import {createCylinderTerrain} from '../rebuild/cylinderTerrain'
import {clearanceTest,variedCylinderLaunch} from '../rebuild/cylinderLaunchSites'
import {cylinderLaunchYaw} from '../rebuild/cylinderCoordinates'

describe('opt-in cylinder launch profile v1',()=>{
  it('leaves the historical runway and heading unchanged even when a v1 site was selected',()=>{
    const field=createCylinderTerrain(387276917)
    const site=variedCylinderLaunch(387276917,field)
    expect(site.kind).toBe('shore')
    const old=cylinderPilot(field)
    expect([old.x,old.y,old.z,old.yaw]).toEqual([field.launchArc,field.launchY,0,cylinderLaunchYaw])
    expect(cylinderPilot(field,site).z).toBe(site.z)
  })
  it.each([
    [2654435761,'inland'],[387276917,'shore'],[1013904226,'inlet'],[3460938654,'inlet']
  ] as const)('chooses a reproducible cruise-safe %s launch site', (seed,kind)=>{
    const field=createCylinderTerrain(seed),site=variedCylinderLaunch(seed,field)
    expect(site.kind).toBe(kind)
    expect(site).toEqual(variedCylinderLaunch(seed,createCylinderTerrain(seed)))
    for(const input of ['straight','left','right','dip'] as const){
      const result=clearanceTest(field,site,input)
      expect(result.impact).toBe(false)
      expect(result.lowest).toBeGreaterThanOrEqual(90)
    }
    if(seed===3460938654)expect(site.y).toBeGreaterThan(inletLaunch(field).y)
  })
})
