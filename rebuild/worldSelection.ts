export type RebuildWorld='variable-cylinder'|'constant-cylinder'|'archipelago'|'inlet'

/** Public links always open the same manual-flight world; older worlds are local diagnostics. */
export function selectRebuildWorld(terrain:string|null,development=false,oldCapture=false):RebuildWorld{
  if(!development)return 'variable-cylinder'
  if(terrain==='classic')return 'inlet'
  if(terrain==='v2'||terrain==='flat'||oldCapture)return 'archipelago'
  return terrain==='constant'?'constant-cylinder':'variable-cylinder'
}

export function useRewriteFixture(terrain:string|null,development:boolean,oldCapture=false){
  return development&&!oldCapture&&terrain==='rewrite'
}
