export type RenderQuality = 'low' | 'balanced' | 'high'

export function normalizeRenderQuality(value: unknown): RenderQuality {
  return value === 'low' || value === 'high' ? value : 'balanced'
}
