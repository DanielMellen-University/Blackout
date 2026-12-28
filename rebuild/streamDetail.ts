/** Retain the current fine radius until the coarse working set is available.
 * Advance and recede by at most 250 m per frame. The fragment shader fades the
 * final 800 m of mineral bands without changing any vertex or contact face. */
export function streamDetail() {
  let radius = 0
  return {
    update(visibleReady: boolean, underPressure: boolean) {
      const target = underPressure ? Math.min(radius, 1000) : visibleReady ? 3200 : radius
      radius += Math.max(-250, Math.min(250, target - radius))
      return radius
    }
  }
}
