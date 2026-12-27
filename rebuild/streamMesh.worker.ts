import { streamMesh } from './streamMesh'
import { packStreamMesh, packetBytes, streamBuffers, type StreamRequest } from './streamPacket'

self.onmessage = (event: MessageEvent<StreamRequest>) => {
  const request = event.data
  const started=Date.now()
  const packet = packStreamMesh(request, streamMesh(request.seed, request.block, true))
  if (request.maxPacketBytes !== undefined && packetBytes(packet) > request.maxPacketBytes)
    throw new Error('Built surface exceeds its reserved packet size')
  self.postMessage({...packet,started,finished:Date.now()}, { transfer: streamBuffers(packet).map(array => array.buffer as ArrayBuffer) })
}
