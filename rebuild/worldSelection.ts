export type RebuildWorld='variable-cylinder'|'constant-cylinder'|'archipelago'|'inlet'

/** The old worlds remain explicit URLs; ordinary Launch uses the streamed tube. */
export function selectRebuildWorld(terrain:string|null,oldCapture=false):RebuildWorld{
  if(terrain==='classic')return 'inlet'
  if(terrain==='v2'||terrain==='flat'||oldCapture)return 'archipelago'
  return terrain==='constant'?'constant-cylinder':'variable-cylinder'
}
