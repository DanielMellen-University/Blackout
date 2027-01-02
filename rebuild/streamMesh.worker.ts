import { horizonReady } from './streamHorizon'
import { streamMesh } from './streamMesh'
import { packStreamMesh, packetBytes, streamBuffers, type StreamRequest } from './streamPacket'

self.onmessage = async (event: MessageEvent<StreamRequest>) => {
  const request = event.data
  if(request.revision===2)await horizonReady
  const started=Date.now()
  const packet = packStreamMesh(request, streamMesh(request.seed, request.block, true, request.revision === 2 || request.revision === 3))
  if (request.maxPacketBytes !== undefined && packetBytes(packet) > request.maxPacketBytes)
    throw new Error('Built surface exceeds its reserved packet size')
  self.postMessage({...packet,started,finished:Date.now()}, { transfer: streamBuffers(packet).map(array => array.buffer as ArrayBuffer) })
}
