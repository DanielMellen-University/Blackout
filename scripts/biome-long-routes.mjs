// Waypoints for generating raw keyboard tapes offline.
export function squeezeRoundTrip(region) {
  const approach=[[-680,-120,-4000],[-680,-120,46600]]
  const arm=region(8).passages.find(p=>p.id==='8/back/lower')
  const outward=region(8).passages.find(p=>p.id==='8/front/lower')
  for(let z=48000;z<=52300;z+=40){
    const offset=z-51000
    const natural=(offset<0?arm:outward).station(Math.abs(offset)/3000).center
    const blend=Math.max(0,Math.min(1,(1200-Math.abs(offset))/500))
    const bend=120*Math.sin(Math.PI*offset/380)*Math.exp(-((offset/500)**2))
    approach.push([natural.x+(bend-natural.x)*blend,natural.y*(1-blend),z])
  }
  const [x,y,z]=approach.at(-1)
  const arc=[]
  for(let i=1;i<=48;i++){
    const angle=Math.PI*i/48
    arc.push([x-105+105*Math.cos(angle),y,z+105*Math.sin(angle)])
  }
  return [...approach,...arc,...approach.slice(0,-1).reverse(),[-680,-120,-6200]]
}

export function directChamberCrossing(region) {
  // Approach the inlet from the preceding region so the full crossing
  // starts at calibrated cruise or nitro, including the first 150 m.
  const home=[-680,-120,-3500], radius=90
  const path=[home]
  for(let i=1;i<=48;i++){
    const angle=Math.PI*i/48
    path.push([home[0]-radius+radius*Math.cos(angle),home[1],home[2]+radius*Math.sin(angle)])
  }
  const outer=[]
  for(let z=-6000;z>=-15040;z-=80){
    const id=Math.floor((z-1)/6000), offset=z-(id+.5)*6000
    const side=offset>=0?'front':'back'
    const arm=region(id).passages.find(p=>p.id===id+'/'+side+'/lower')
    outer.push(arm.station(Math.abs(offset)/3000).center.toArray())
  }
  const [x,y,z]=outer.at(-1)
  path.push(...outer)
  for(let i=1;i<=48;i++){
    const angle=Math.PI*i/48
    path.push([x+radius-radius*Math.cos(angle),y,z-radius*Math.sin(angle)])
  }
  return [...path,...outer.slice(0,-1).reverse(),[-680,-120,-5600],[-680,-120,47600],
    region(8).passages.find(p=>p.id==='8/back/lower').station(.85).center.toArray()]
}
