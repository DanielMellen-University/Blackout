import { streamMesh } from './streamMesh'
import { packStreamMesh, streamBuffers, type StreamRequest } from './streamPacket'

self.onmessage = (event: MessageEvent<StreamRequest>) => {
  const request = event.data
  const packet = packStreamMesh(request, streamMesh(request.seed, request.block))
  self.postMessage(packet, { transfer: streamBuffers(packet).map(array => array.buffer as ArrayBuffer) })
}
