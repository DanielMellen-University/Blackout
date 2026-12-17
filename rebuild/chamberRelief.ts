import {hash,ramp} from './terrainNoise'

const mix=(a:number,b:number,t:number)=>a+t*(b-a)
const span=448000
// Pick the dominant landform before cutting individual passes. Boundaries
// move independently of the climate, so deserts and glaciers can both
// contain low plains, high benches, foothills and isolated ranges.
function province(z:number,seed:number){
  const d=z/span,id=Math.floor(d)
  const unit=(i:number,salt:number)=>hash(i,salt,seed)/2**32
  const blend=ramp(.32,.93,d-id+.11*Math.sin(z/147000+seed%23))
  const type=(i:number)=>{
    const n=unit(i,307)
    return n<.30?0:n<.75?1:2
  }
  const a=type(id),b=type(id+1)
  const flats=mix(+(a===0),+(b===0),blend)
  const alpine=mix(+(a===2),+(b===2),blend)
  const shelf=mix(unit(id,308),unit(id+1,308),blend)
  const phase=unit(0,309)*2*Math.PI+z/325000+.52*Math.sin(z/158000+unit(0,310)*6)
  return {flats,alpine,shelf,phase}
}

// Stagger the three sectors between skylight decks. Changes of province
// coincide with the completely graded glass, keeping the join invisible.
export function reliefRow(z:number,seed:number){
  return [province(z,seed),province(z,seed+4663),province(z,seed+8203)]
}

export function landform(row:ReturnType<typeof province>,angle:number,z:number,relief:number,
  mass:number,fold:number,cut:number,country:number){
  const {flats,alpine,shelf,phase}=row
  const plain=1100+6800*shelf+860*mass+350*fold+180*cut
  const terrace=ramp(.57,.82,shelf)*ramp(-.38,.26,mass+.2*fold)
  const rolling=9600+9100*mass+4900*fold+1100*cut+5700*country+14600*terrace
  const low=mix(rolling,plain,flats)
  if(!alpine)return low

  // A long tilted spine carries a few major summits. Fold and climate
  // erode the flanks without putting a second row of peaks on every toe.
  const ridge=Math.cos(3*angle+phase+.48*mass+.10*fold)
  const shoulder=ramp(-.56,1,ridge)
  const crown=ramp(.61,1,ridge)
  const prominence=ramp(-.86,.93,Math.cos(2*angle-z/106000+.5*mass+phase*.3))
  const height=(.32*shoulder+.63*crown+.12*mass+.095*fold+.032*cut+.18*country)
    *(.46+.74*prominence)
  return low+alpine*(.40+.60*ramp(91000,142000,relief))*Math.min(relief,298000)*shoulder*Math.max(0,height)
}
