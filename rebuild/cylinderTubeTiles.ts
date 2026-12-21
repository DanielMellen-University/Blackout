import { Vector3 } from 'three'
import { cylinderColumns,cylinderStep } from './cylinderCoordinates'
import { tubePoint,type TubeVector } from './cylinderTubeProfile'
import { buildTubeLattice,createTubeSurface,restoreTubeLattice,type TubeProfile,type TubeSampler } from './cylinderTubeSurface'
import { joinTubeShore } from './cylinderTubeShore'
import type { TerrainQuery } from './terrainQuery'
import type { TubeTilePrefetch } from './cylinderTubeTilePrefetch'

const coarseStep=1024,coarseCells=24,coarseColumns=128
// The local Float32 vertices in a Massive chamber can be over 2^20 m
// from their tile origin. A 1/16 m world grid loses its last bit there;
// adjacent integer origins can then round the same edge in opposite
// directions. 1/8 m stays exact until 2^21 m, beyond the largest radius
// plus the maximum movement of the centreline over half a tile.
const quantum=1/8
export const tubeTileSpan=coarseStep*coarseCells*cylinderStep
// The legacy shader finishes blending into clear sky at 3.25 Mm.
// Over 3.6 Mm of centreline remains in either direction, even on a shift.
export const tubeWindowRadius=16
export const maxTubeWindowRadius=34
export const detailTileRadius=7 // 15 fine tiles, up from 5
export const tubeTileAt=(z:number)=>Math.floor(z/tubeTileSpan)
const rounded=(x:number)=>Math.round(x/quantum)*quantum

export function buildTubeTileData(profile:TubeProfile,field:TubeSampler,id:number,
  detailed=false,stitch:readonly [boolean,boolean]=[false,false]){
  if(!Number.isSafeInteger(id))throw new RangeError('Expected a whole tube tile number.')
  const mid=(id+.5)*tubeTileSpan
  const c=profile.section(mid).center,origin:TubeVector=[Math.round(c[0]),Math.round(c[1]),Math.round(c[2])]
  const columns=coarseColumns*(detailed?2:1),cells=coarseCells*(detailed?2:1),rowStep=coarseStep/(detailed?2:1)
  const j0=id*cells*rowStep,j1=j0+cells*rowStep
  const lattice=buildTubeLattice(profile,field,Array.from({length:cells+1},(_,i)=>j0+i*rowStep),
    columns,origin,Math.floor(mid/65536)*65536,quantum,stitch)
  const shore=joinTubeShore(lattice,quantum)
  // Each side looks one row over the same boundary. Geometries can retire
  // independently without changing the grade or paint of their neighbors.
  // Read all in-tile heights from the finished lattice. Only one
  // exterior row per end needs sampling, shared by land and water.
  const exterior=[j0,j1].map((row,end)=>{
    const values=new Float32Array(columns*3)
    const step=stitch[end]?coarseStep:rowStep
    for(let i=0;i<columns;i++)
      field.renderSample(i*cylinderColumns/columns,row+(end?step:-step),values,i*3)
    return values
  })
  function edges(sea:boolean){
    const N=columns+1,k=sea?2:0
    const n=new Vector3(),a=new Vector3(),b=new Vector3(),du=new Vector3(),dz=new Vector3()
    return [j0,j1].map((row,end)=>{
      const data=new Float32Array(N*3),section=profile.section(row*cylinderStep)
      const angleStep=stitch[end]?2:1,axialStep=stitch[end]?coarseStep:rowStep
      const prev=profile.section((row-axialStep)*cylinderStep),next=profile.section((row+axialStep)*cylinderStep)
      const point=(target:Vector3,s:typeof section,i:number,j:number)=>{
        const wrapped=(i+columns)%columns
        const height=j<j0||j>j1?exterior[end]![3*wrapped+k]!:
          lattice.bed[3*((j-j0)/rowStep*N+wrapped)+k]!
        const p=tubePoint(s,wrapped/columns*2*Math.PI,height)
        return target.set(rounded(p[0]),rounded(p[1]),rounded(p[2]))
      }
      for(let i=0;i<columns;i++){
        du.subVectors(point(a,section,i+angleStep,row),point(b,section,i-angleStep,row))
        dz.subVectors(point(a,next,i,row+axialStep),point(b,prev,i,row-axialStep))
        // The same face winding as the interior index buffer.
        n.crossVectors(dz,du).normalize().toArray(data,i*3)
      }
      data.set(data.subarray(0,3),3*columns)
      return data
    }) as [Float32Array,Float32Array]
  }
  const {signed,faces,...flat}=lattice
  return {id,origin,lattice:flat,shore,detailed,landEdges:edges(false),waterEdges:edges(true)}
}
export type TubeTileData=ReturnType<typeof buildTubeTileData>
export function activateTubeTile(profile:TubeProfile,data:TubeTileData){
  const lattice=restoreTubeLattice(data.lattice)
  return {...data,lattice,surface:createTubeSurface(profile,lattice,data.shore)}
}
export function buildTubeTile(profile:TubeProfile,field:TubeSampler,id:number,
  detailed=false,stitch:readonly [boolean,boolean]=[false,false]){
  return activateTubeTile(profile,buildTubeTileData(profile,field,id,detailed,stitch))
}
export type TubeTile=ReturnType<typeof buildTubeTile>
type Hooks={added?:(tile:TubeTile)=>void;removed?:(tile:TubeTile)=>void}
type ReadyTile=ReturnType<TubeTilePrefetch['take']>
export type TubeWarmup={worker:number;sync:number;total:number}

export function createTubeWindow(profile:TubeProfile,field:TubeSampler,home:number,hooks:Hooks={},radius=tubeWindowRadius,
  detail:readonly [number,number]|'follow'|null=null,prefetch:TubeTilePrefetch|null=null,recordBuilds=false,deferred=false){
  if(!Number.isInteger(radius)||radius<1||radius>maxTubeWindowRadius)throw new RangeError('Invalid tube window radius.')
  const tiles=new Map<number,TubeTile>()
  let owner=tubeTileAt(home),created=0,evicted=0,peak=0,shifts=0,refined=0
  let boot=true
  const builds:{id:number;source:'worker'|'sync';needed:boolean;mainMs:number;workerMs:number|null;latencyMs:number|null}[]=[]
  let focus=owner
  const rolling=detail==='follow'
  const fineRadius=Math.min(detailTileRadius,radius-1)
  const fine=(id:number)=>detail==='follow'?Math.abs(id-focus)<=fineRadius:detail!==null&&id>=detail[0]&&id<=detail[1]
  const spec=(id:number)=>({id,detailed:fine(id),stitch:[fine(id)&&(rolling||!fine(id-1)),fine(id)&&(rolling||!fine(id+1))] as const})
  function add(id:number,needed=true,prepared:ReadyTile=null){
    const old=tiles.get(id)
    if(old&&(!rolling||old.detailed===fine(id)))return
    const plan=spec(id)
    const ready=prepared??prefetch?.take(id)
    // A reversal can change the required resolution while a packet is in flight.
    const packet=ready?.data.detailed===plan.detailed?ready:null
    if(!packet&&!needed&&prefetch?.request(plan))return
    // A camera window never waits for a future message to cover a required
    // tile. The same deterministic builder takes over on misses or failure.
    if(needed&&!packet)prefetch?.neededNow(id)
    const sample=recordBuilds&&!boot,t=sample?performance.now():0
    const tile=packet?activateTubeTile(profile,packet.data):buildTubeTile(profile,field,id,plan.detailed,plan.stitch)
    // A fast crossing can outrun a pending downgrade. Enforce the
    // one-tile overlap budget even if worker replies are starved.
    if(rolling&&tile.detailed&&refined>=2*fineRadius+2){
      for(const [i,t]of tiles)if(t.detailed&&!fine(i)){add(i,true);break}
    }
    if(old)remove(id,old)
    if(tile.detailed)refined++
    hooks.added?.(tile)
    tiles.set(id,tile);created++;peak=Math.max(peak,tiles.size)
    if(sample){
      if(builds.length>=12)builds.shift()
      builds.push({id,source:packet?'worker':'sync',needed,mainMs:performance.now()-t,
        workerMs:packet?.buildMs??null,latencyMs:packet?.latencyMs??null})
    }
  }
  function remove(id:number,tile:TubeTile){
    if(tile.detailed)refined--
    hooks.removed?.(tile);tiles.delete(id);evicted++;lu=NaN
  }
  function fill(){
    for(let id=owner-radius;id<=owner+radius;id++)
      if(!tiles.has(id)||Math.abs(id-owner)<=1)add(id)
  }
  function maintain(z:number,velocity=0){
    const id=tubeTileAt(z)
    if(rolling){
      // Look two seconds ahead. Hysteresis keeps short reversals near a
      // boundary from rebuilding both ends of the band every frame.
      const predicted=(z+Math.max(-90000,Math.min(90000,velocity*2)))/tubeTileSpan
      if(predicted<focus-.10||predicted>focus+1.10||Math.abs(id-focus)>1)
        focus=Math.floor(predicted)
    }
    if(id!==owner){
      owner=id;shifts++
      prefetch?.retain(owner-radius-1,owner+radius+1)
      for(const [t,tile]of tiles)if(Math.abs(t-owner)>radius+1)remove(t,tile)
      fill()
    }
    if(rolling){
      // The canonical coarse rim on both ends lets either neighbor
      // change resolution independently. Replace only distant tiles,
      // one per frame, prioritizing approaching terrain before retirement.
      for(let i=focus-fineRadius;i<=focus+fineRadius;i++){
        const t=tiles.get(i)
        if(t&&!t.detailed){add(i,Math.abs(i-owner)<=1);return tiles.get(owner)!}
      }
      for(const [i,t]of tiles)if(t.detailed&&!fine(i)){
        add(i,false);return tiles.get(owner)!
      }
    }
    const fraction=z/tubeTileSpan-owner
    if(fraction>.60&&(!rolling||velocity>0))add(owner+radius+1,false)
    else if(fraction<.40&&(!rolling||velocity<0))add(owner-radius-1,false)
    else if(rolling&&prefetch&&fraction>=.40&&fraction<=.60&&velocity!==0){
      // Prepare the outer tile before the next detail shift competes for
      // the worker's single ready slot. Adoption still uses the same rim.
      const ahead=owner+Math.sign(velocity)*(radius+1)
      if(!tiles.has(ahead))prefetch.request(spec(ahead))
    }
    return tiles.get(owner)!
  }
  // Meter-scale grace only for closed, shared borders. This is not a
  // fallback height field: every result is a triangle present on screen.
  const halo=2
  function cast(u:number,z:number,bare=false){
    const id=tubeTileAt(z)
    const local=tiles.get(id)?.surface.cast(u,z,bare,halo)??null
    const frac=z-id*tubeTileSpan
    const adjacent=frac<halo?id-1:tubeTileSpan-frac<halo?id+1:undefined
    if(adjacent===undefined)return local
    const other=tiles.get(adjacent)?.surface.cast(u,z,bare,halo)??null
    return !local||other&&other.height>local.height?other:local
  }
  let lu=NaN,lz=NaN,last:NonNullable<ReturnType<typeof cast>>
  function ground(u:number,z:number){
    // A retired tile must never be returned out of the visible cache.
    if(u!==lu||z!==lz||!tiles.has(tubeTileAt(z))){
      const hit=cast(u,z)
      if(hit===null)throw new RangeError('No drawn surface at this streamed flight position.')
      lu=u;lz=z;last=hit
    }
    return last
  }
  const terrain:TerrainQuery={
    height:(u,z)=>cast(u,z,true)?.height??ground(u,z).height,
    surface:(u,z)=>ground(u,z).height,
    agl:(u,h,z)=>h-ground(u,z).height,
    isWater:(u,z)=>ground(u,z).water,
    sampleMany(pairs,output){
      if(pairs.length%2||pairs.length/2>output.length)throw new RangeError('Expected x,z pairs and enough output.')
      for(let i=0;i<pairs.length;i+=2)output[i/2]=ground(pairs[i]!,pairs[i+1]!).height
    },
    // Bending can make the axial chart change by more than the rigid
    // hull's metric reach. Err toward the exact sampled hull at joins.
    clearsHull(u,h,z,reach){return tiles.get(tubeTileAt(z))?.surface.terrain.clearsHull?.(u,h,z,reach*1.6+.1)??false}
  }
  if(!deferred){fill();boot=false}
  let preparing=false
  async function prepare(progress:(done:number,total:number)=>void,aborted:()=>boolean=()=>false):Promise<TubeWarmup>{
    if(!boot||preparing)throw new Error('A tube grid can only be staged once before flight.')
    preparing=true
    const first=owner-radius,last=owner+radius,total=last-first+1
    const result={worker:0,sync:0,total}
    const ask=(id:number)=>prefetch?.waitFor(spec(id),1800)??Promise.resolve(null)
    const check=()=>{if(aborted())throw new Error('Variable tube preparation canceled.')}
    progress(0,total)
    let upcoming=ask(first)
    for(let id=first;id<=last;id++){
      const packet=await upcoming
      check()
      if(id<last)upcoming=ask(id+1)
      // One main-thread activation or synchronous fallback per task.
      // Permit actual browser input/loading paints even if worker-less.
      await new Promise<void>(resolve=>setTimeout(resolve,0))
      check()
      add(id,true,packet)
      if(packet)result.worker++;else result.sync++
      progress(id-first+1,total)
    }
    boot=false
    return result
  }
  function stats(){
    let samples=0
    for(const tile of tiles.values()){
      samples+=tile.lattice.bed.length/3
    }
    return {owner,focus,shifts,created,evicted,peak,resident:tiles.size,samples,refined,detailed:tiles.get(owner)!.detailed,
      first:Math.min(...tiles.keys()),last:Math.max(...tiles.keys()),core:[owner-radius,owner+radius],
      ...(recordBuilds?{builds:builds.slice()}:{})}
  }
  return {terrain,cast,maintain,stats,prepare,tile:(id:number)=>tiles.get(id)}
}
