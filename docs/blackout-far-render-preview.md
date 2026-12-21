# Blackout: far habitat visibility preview

This is a preview, not a Pages release. No flight, contact, terrain generation,
or fine terrain streaming settings change. The precise world keeps its current
1,560 km sight range. A separately framed visual proxy extends the visible
habitat to **4,680 km along each unobstructed sightline**. That is eye-to-wall
distance, not the axial chart distance or the distance traveled. Wall geometry
still hides what is behind it; no promise is made to see around bends or to see
a wall when aiming directly down an open axis beyond that range.

## Cost and handoff

The far layer uses the same deterministic field as the precise terrain, with one
coarse land-or-water surface rather than shore meshes, details, or collision.
It keeps at most 19 coarse tiles (1,536 triangles per tile before culling),
replacing one tile per normal coarse-boundary crossing. Adjacent tiles share
quantized vertices and color at the seam. Off-camera and fully near proxy
tiles aren't submitted; the visible transfer opening also bounds distant draws.
There is a separate depth buffer. The proxy draws at half display resolution in
each dimension (one quarter of the pixels); precise foreground blends into it
over 1,090–1,540 km rather than flickering through a dotted transition.
The precise flight/render mesh, jet, and HUD keep their usual resolution.

## Reproduce

Use Node 22 and the normal package install. To compare against exact integration
base `4d363b39b106f1a30201a0b6135f67040cc27e92`, build that commit in a clean
checkout and set `FAR_BASELINE_ROOT` to its absolute checkout path. Without it,
the benchmark compares against the same build with `?distant=off`.

```sh
npm test -- --reporter=dot
npm run build
npm run cylinder:smoke
FAR_BASELINE_ROOT=/path/to/clean-main node scripts/cylinder-tube-far-preview.mjs --massive
FAR_BASELINE_ROOT=/path/to/clean-main FAR_VIEWPORT=640x360 \
  node scripts/cylinder-tube-far-preview.mjs --brief --no-shots --no-bands
node scripts/cylinder-tube-far-preview.mjs --bands-only
```

The Massive pass uses the normal Launch button, manual climb, and middle-mouse
orbit at low and high altitude: forward, overhead, left, and right. Paired
world position, aircraft attitude, camera pose, time, and surface clearance
must agree. The direct ceiling and side shots reject a broad blank background.
The axial shot intentionally permits open sky beyond the maximum range. The
test-only range overlay measures visible proxy pixels after foreground
occlusion; its highest band is 4,500–4,680 km. It is not part of the game.
The contact and stream geometry tests also cover the seams, residency cap,
land/water surface choice, and unobstructed geometric rays at 1,560, 3,120,
and 4,675 km. Run the browser script with `--webkit` for an independent engine.

Software timings are fixed-input browser callback samples, not actual FPS.
Even the synchronized samples on a software renderer are not a substitute for
a real GPU. Keep the preview off main and the public demo until paired GPU
frame pacing, long-flight streaming, visual checks, and required CI pass.
