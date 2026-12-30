// Observe the world-space draw transform and index count submitted by Three.
// Each coarse packet supplies the exact count of its two silhouette draws.
export function observeHandoff(delayReplies) {
  const gl=WebGL2RenderingContext.prototype
  const modelUniforms=new WeakSet(),counts=new Map(),ready=new Map(),delayed=[]
  let matrixBlock=null,draws=[]
  const location=gl.getUniformLocation
  gl.getUniformLocation=function(program,name){
    const loc=location.call(this,program,name)
    if(loc&&name==='modelMatrix')modelUniforms.add(loc)
    return loc
  }
  const matrix=gl.uniformMatrix4fv
  gl.uniformMatrix4fv=function(loc,transpose,v,...rest){
    if(modelUniforms.has(loc)){
      const block=v[14]/512
      matrixBlock=v[12]===0&&v[13]===0&&Number.isInteger(block)?block:null
    }
    return matrix.call(this,loc,transpose,v,...rest)
  }
  const draw=gl.drawElements
  gl.drawElements=function(mode,n,type,offset){
    if(matrixBlock!==null)draws.push([matrixBlock,n])
    return draw.call(this,mode,n,type,offset)
  }
  const desc=Object.getOwnPropertyDescriptor(Worker.prototype,'onmessage')
  Object.defineProperty(Worker.prototype,'onmessage',{...desc,set(fn){
    desc.set.call(this,function(event){
      const packet=event.data
      for(const shell of packet.horizon??[])counts.set(shell.block,shell.index.length)
      if(delayReplies&&window.handoffFlying&&packet.serial%5===0){
        delayed.push(packet.serial)
        setTimeout(()=>fn.call(this,event),225)
      }else fn.call(this,event)
    })
  }})
  window.addEventListener('blackout-stream-evidence',({detail:p})=>{
    if(p.type==='ready')ready.set(p.block,p.serial)
  })
  window.readHandoff=block=>({block,coarseIndexCount:counts.get(block)??0,latestReadySerial:ready.get(block),
    draws:draws.filter(([b])=>b===block).map(([,n])=>n),delayed:delayed.length})
  window.resetHandoff=()=>{draws=[]}
}
