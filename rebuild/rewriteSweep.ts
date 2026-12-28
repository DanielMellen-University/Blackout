export class SweepTopologyError extends Error {}

type Ring={ids:number[],x:number,y:number,weight:number[],perimeter:number}
/** Stitch the actual oriented polygon boundaries of two volume collars. */
export function joinForkCollars(low:Map<number,number>,high:Map<number,number>,xyz:number[],face:(a:number,b:number,c:number)=>void){
  const x=(i:number)=>xyz[3*i]!,y=(i:number)=>xyz[3*i+1]!
  function loops(edges:Map<number,number>,flip:boolean){
    const seen=new Set<number>(),rings:Ring[]=[]
    for(const start of edges.keys()){
      if(seen.has(start))continue
      const ids:number[]=[]
      let id=start
      while(!seen.has(id)){
        ids.push(id);seen.add(id)
        const next=edges.get(id)
        if(next===undefined)throw new SweepTopologyError('Open volume collar')
        id=next
      }
      if(id!==start||ids.length<3)throw new SweepTopologyError('Non-manifold volume collar')
      if(flip)ids.reverse()
      const cx=ids.reduce((s,i)=>s+x(i),0)/ids.length,cy=ids.reduce((s,i)=>s+y(i),0)/ids.length
      // Anchor both rings to the same radial half-plane.
      const angle=(i:number)=>Math.abs(Math.atan2(y(i)-cy,x(i)-cx))
      const anchor=ids.reduce((best,i)=>angle(i)<angle(best)?i:best)
      const offset=ids.indexOf(anchor)
      ids.push(...ids.splice(0,offset))
      let perimeter=0
      const weight=ids.map((id,index)=>{
        const next=ids[(index+1)%ids.length]!
        perimeter+=Math.hypot(x(next)-x(id),y(next)-y(id))
        return perimeter
      })
      rings.push({ids,x:cx,y:cy,weight:weight.map(w=>w/perimeter),perimeter})
    }
    return rings
  }
  const bottom=loops(low,false),top=loops(high,true)
  if(bottom.length!==top.length)throw new SweepTopologyError('A sweep crossed a junction')
  for(const a of bottom){
    const distance=(r:Ring)=>Math.hypot(a.x-r.x,a.y-r.y)
    top.sort((r,s)=>distance(r)-distance(s))
    const b=top.shift()!
    let i=0,j=0
    while(i<a.ids.length||j<b.ids.length){
      const ai=a.ids[i%a.ids.length]!,bj=b.ids[j%b.ids.length]!
      if((a.weight[i]??Infinity)<=(b.weight[j]??Infinity)){
        const next=a.ids[++i%a.ids.length]!
        face(next,ai,bj)
      }else{
        const next=b.ids[++j%b.ids.length]!
        face(ai,bj,next)
      }
    }
  }
}
