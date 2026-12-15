# Blackout cylinder study: width, bends, and twist

This is an isolated fixed-camera experiment. It does not load on ordinary Launch. The constant, widening, bent, and twisted panels all use the same seeded Blackout terrain samples and 64° field of view. The camera sits 18 km above the same chart location in each panel. No sky image substitutes for terrain in the distance probe.

## Shape

- Keep the canonical angular chart. The same longitude, climate, mountain, and river are sampled even when the local circumference changes.
- The radius at normalized position \(t\) through a chamber is \(48\,\mathrm{km}(1+\sin^4(\pi t)+2\sin^6(\pi t))\). Thus the diameter is 96 km at either neck and 384 km at the crest. The exact integral average on **every** chamber is 192 km: the two powers of sine have means \(3/8\) and \(5/16\), and \(1+3/8+2(5/16)=2\). The seeded length of a chamber cannot bias that average. Two differently sized chambers fill each fixed 7,200 km block; finding a chamber never walks earlier blocks. The radius and its first three derivatives meet smoothly at the necks.
- In bend mode the station is the actual length along a gentle, unit-speed curved centreline. Its tangent is always within 10.9° of the long axis; its curvature radius is about 5,394 km. Bend alone uses a parallel-transported deck frame, so it doesn't secretly twist the terrain. Twist optionally rotates longitude around that frame. In the matched world 616 approach, the curve turns about 5° and terrain rotates about 24° over the next 500 km.
- Non-intersection for the 210 km design envelope: the product of curvature and envelope radius is below 0.04. A pair of sections more than 428 km apart cannot overlap because the global axial component advances at \(\cos(.19)\) metres per station metre. For nearer sections, the chord's component along the first tangent is at least 99.6% of their station separation; the other section can project at most 4% of that separation along that tangent. The cross-sections therefore cannot meet. Twist does not change that argument.
- The proof draws open-ended terrain only. The finite far mesh fades to sky well past the requested 500 km, with no cap or painted far wall. Large terrain layers are deliberately coarse in this study. It is not a speed benchmark or a claim about the production renderer.

## Reproduce and verify

```sh
npm test -- tests/cylinderTubeProfile.test.ts
node scripts/cylinder-radius-proof.mjs
```

The script builds the separate `radius-proof.html`, produces four screenshots, and writes `artifacts/variable-tube/geometry-proof.json`. The distance probe samples truly visible pixels around 100, 300, 500, and 1,000 km along the centreline; terrain occlusion naturally differs by direction. It never serves these checks as the normal game.

## Flight integration gate

Use a **single chart-to-world mapping** for every layer, not an isolated shader warp:

1. In a section, a sampled height is radial elevation above the nominal shell. Place it at \(C(s)+(R(s)-h)(\cos\theta D(s)+\sin\theta U(s))\), using the same frame for rock, water, and chart references. Radial clearance is the height along that spoke down to the visible surface, not altitude relative to the current fixed radius.
2. For contact, intersect a world-space ray along that spoke with the **same triangles** the renderer submits. Also intersect the hull sweep, particularly at 8× traversal; no path that samples a differently warped height field qualifies. For an arbitrary physical hull point, recover its station from \((P-C(s))\cdot T(s)=0\), then resolve longitude and radial elevation in that physical cross-section. The small curvature bound makes the local solve well conditioned.
3. Transport the aircraft and camera frame with local geometry. World velocity along the axis is not a raw increment to old chart coordinates: at a widening throat, a straight world-space trajectory gains radial altitude even with no pitch input. Preserve actual speed in metres per second and existing hold/release behavior. Water in this fictional habitat remains an art decision; today's sampled channels are not a fluid simulation.
4. For the production renderer, supply the same section pose to every clipmap and both distant continuations. Derive an incoming parent's chord from its actual anchor points, not a fresh sample at the midpoint. Do the same for gradients and water; test both directions, multiple seeds, longitude wrap, and high speeds. Rework conservative row bounds and the constant-radius backstop before enabling the mode outside an explicit preview.

The gallery is fixed-camera, but a separate **survey flight** now exercises steps 1–3. It is still not the streamed production game.

## Play the bounded prototype

Start the repository's Vite development server with `npm run dev` and open `/radius-flight.html?shape=twist&seed=616`. Add `&start=wide` to launch at 384 km or `&start=neck` to launch at 96 km. The shape can also be `radius` (straight centreline), `bend` (no explicit terrain twist), or `fixed`. Normal Launch never loads this prototype.

The survey flight uses the normal keyboard/assistance logic and 8× travel. The slow-changing terrain data is fixed for this prototype: rock, water and contact share the same warped vertex buffers and triangle diagonal. Collision rejects a hit on the clipped side of a shoreline just like the shader, and the radial altitude indicator intersects that same terrain. A conservative box hierarchy skips contact work only when the hull is away from every nearby submitted surface. Physical moves are converted back to chart position, so the jet does not teleport outward as the room widens.

```sh
npm test -- tests/cylinderTubeProfile.test.ts tests/cylinderTubeSurface.test.ts
node scripts/cylinder-tube-flight.mjs
```

The flight script builds its own production entry and exercises actual keyboard and button events. World 616 crossed the angular seam, flew 115.5 km while the chamber widened from 160.6 km to 190.4 km, boosted, pitched, paused/resumed, reset, and made exact contact with a drawn land triangle. World 73 made exact contact with drawn water. Two additional flights launched at 96 km and 384 km. The browser renders only the axial strips whose conservative bounds occupy the camera view; in the two matched endpoint flights it removed 45–50% of submitted triangles without changing a pixel. `&rows=all` opts out of that submission filter for auditing. The wire-up never changes the collision mesh. Browser screenshots and the numerical trace are in `artifacts/variable-tube-flight/` (override with `SURVEY_OUT`).

The current bounded course ends 620 km from its start and reserves clearance around the central axis. This is deliberate: no streamed movement outside the tested envelope, no conclusions about real hardware FPS, no claim that the coarse preview terrain is final. Its art, flight HUD, and radius-aware renderer are not substitutions in the default game.

For a one-file demo, run `node scripts/cylinder-tube-portable.mjs`. Open `artifacts/variable-tube-portable/Blackout-Tube-Flight-Preview.html` in Chrome. The packaging script flies the file in offline Chromium, checks that it makes no HTTP requests, and leaves the proof and file hash alongside it. No development server is needed once the file exists.

## Play the separate streaming experiment

Open `/radius-stream.html?seed=616` on the Vite server. This is separate from both the bounded fallback and the normal game. It keeps the actual warped terrain moving in and out of memory around the aircraft rather than ending at 620 km. The old 96 km and 384 km exact starts remain on `radius-flight.html`. The streamed survey starts on the approach so window replacements can be flown without moving the aircraft artificially.

- The tile grid has 128 angular sectors and 24 axial cells per tile, about 226.2 km long each. The closest 33 tiles are retained in both directions, with up to two prefetched neighbors. Outside terrain blends to the existing sky color by 3,250 km; the inner edge of the unloaded region is farther than that even after curvature and the largest radius are accounted for. There is no end cap or opaque backdrop.
- Shared boundaries agree to the same 1/16 m stored world-position grid, on both axes. Integer-metre local render origins are adjusted at the window boundary; normals look across the boundary and the procedural material phase is registered. Retaining the overlapping tiles means the geometry under the aircraft does not change when a window moves or reverses.
- A mixed land/water face uses a single fitted shoreline edge for both surfaces. Without it, interpolated material cuts on independently warped faces leave very narrow slits. HUD clearance, camera clearance and hull contact query the actual submitted triangles; there is no invisible fallback through the slit. The bare-land query is for the underlying bed, not water contact.
- This first streamed survey uses one deliberately coarse mesh density and bounded, synchronous tile preparation. Fine shore shapes, mountain silhouettes, near/far resolution changes, worker scheduling, ordinary-game cameras and real-device frame pacing still need a production pass. Far objects can also be hidden by real hills or bends. Nothing here enables the prototype in the standard game.

```sh
npm test -- tests/cylinderTubeTiles.test.ts
node scripts/cylinder-tube-stream.mjs
node scripts/cylinder-tube-portable.mjs --stream
```

The browser proof crosses two windows ahead and one back after a turn, goes past the old 620 km limit in another world, and checks both exact land/water contact and visible foreground on each contact frame. Captures and traces are under `artifacts/variable-tube-stream/` (override with `TUBE_STREAM_OUT`). The optional single-file version is `artifacts/variable-tube-stream-portable/Blackout-Streamed-Tube-Preview.html`.

## Refine the playable survey belt

`/radius-detail.html?seed=43819` is a separate opt-in preview. Its five launch-area tiles use 256 angular sectors and about 4.71 km axial sampling instead of 128 sectors and 9.42 km. Outside that fixed belt the existing streamed density continues. Density does not change as the aircraft approaches a point, even on reverse flight or after resetting, so terrain cannot pop into the collision path just because the view moved. The ordinary game, original stream page, and portable fallback do not select this belt.

Each transition triangulates two dense cells onto the existing sparse edge using only its original vertices. Land, water openings, and material grade agree along the actual shared edge. The normal to a fitted shoreline is interpolated within the same border, and the renderer and collision ray use the very same fan triangles. Both tile directions and the angular wrap are covered by the tests.

```sh
node scripts/cylinder-tube-detail.mjs
node scripts/cylinder-tube-stream.mjs --detail
```

The first script flies two matched low passes with identical positions, controls, and speeds, then captures the coarse and refined views. In 6,912 field probes per world, the 95th-percentile elevation error fell from 2,599 to 929 m in world 616 and from 2,776 to 896 m in world 43819. This resolves better shapes, not surface texture detail. Submitted draw counts did not change on these routes, but their median triangles rose from 107–109 thousand to 168–169 thousand. That is a geometric budget, not a hardware speed measurement. The second script flies the turn/return and passes the last refined tile in another world before testing dry and wet contacts. Keep this optional until a worker-driven, visibility-aware detail budget passes real-device tests.

### Optional offscreen sector submission

Add `&submit=sectors` to the detailed survey only. A fixed dense tile also keeps its existing faces in an angular packet order. Each packet has conservative bounds around the actual, already-joined land and water vertices. Choose the shorter of the original axial range and the circular range containing every visible packet. A compact 16-bit index buffer stores the original order plus two adjacent copies of the sector order, so even a range across the angular seam still uses one draw per layer. No vertices, normals, physical terrain queries, lights, or speeds change. Narrow triangles at fitted shores and the coarse/fine fan are in the same packet system as ordinary terrain.

```sh
node scripts/cylinder-tube-detail.mjs --offscreen
node scripts/cylinder-tube-stream.mjs --detail
TUBE_CULL_REFERENCE=artifacts/variable-tube-detail/route node scripts/cylinder-tube-stream.mjs --detail --offscreen
```

The matched low passes reduced the median paired triangle count by 18.3% and 24.5% without an extra draw. The 728.9 km flight reduced it by 14.0%, the turn by 26.7%, and the return leg by 10.8%. All flight poses, clearances and land/water contacts matched; 12 of 14 captures were byte-identical, and each of the other two differed by one isolated pixel by at most 3/255. Extra GPU index data was at most 0.80 MiB across the five tested dense tiles. This measures how much geometry is submitted; it does not measure real-device FPS.

Production gate: prepare the packets off the render thread with the same authoritative mesh as the hull solver, freeing them when the surface tile retires. Test both quality presets with matched low dives, distant silhouettes, wet/dry transitions, turns, restarts, and angular wraps. Compare median and 95th-percentile frame times and the largest upload/management spike on real integrated and discrete GPUs; if the index-memory or CPU cost outweighs the smaller submissions, leave the unmodified path available. No version of this experiment enables it in the standard launch.

### Optional worker-prefetched windows

Open `/radius-detail.html?seed=616&submit=sectors&tileBuild=worker` over the Vite server. The normal launcher, standard preview settings, and ready standalone files are unchanged. The first 33 tiles are still prepared before Launch. After that, one dedicated browser worker prepares the next outside tile as the aircraft approaches a window boundary. The job uses the same seed and exact terrain grid as the synchronous build. It transfers the actual rock, water, shoreline and grade buffers, not a height approximation. The render thread activates those buffers and creates the contact hierarchy and render objects, so neither activation nor the GPU upload is free.

The client allows one in-flight job, one latest pending lookahead, and one completed packet. If a core tile is needed first, the usual synchronous build immediately fills it and discards the delayed packet. Missing worker or runtime errors also leave the same synchronous path in service. Unloaded lookahead is already outside the visible 3,250 km fade, and no core terrain is removed before its replacement exists.

```sh
npm test -- tests/cylinderTubeTileWorker.test.ts tests/cylinderTubeTiles.test.ts
node scripts/cylinder-tube-worker.mjs
```

The browser proof runs the same real keyboard route with and without the dedicated worker, then holds one real response and disables worker creation on two additional flights. The worker prepared and supplied both moving tiles before they were needed; the aircraft crossed twice and crossed back. Flight state and all five comparison pictures matched the synchronous path exactly, including the missed-deadline and unavailable-worker crossings. The two measured tile additions used 10.8 and 19.2 ms on the main thread when built synchronously, versus 4.3 and 3.3 ms for activation from the worker. Each transferred packet held approximately 0.60 MiB of buffers, and the first cold reply took 224 ms to reach the client. These are two diagnostic observations, not guarantees. Add `&tileStats=1` for the trace; none of these numbers measures GPU rendering speed. Further production work should stage initial warmup and measure both activation and upload spikes on real hardware before using the worker path in the standard game.

### Explicit native-title bridge

For a local test, run `npm run dev -- --mode tube-preview` and open `/?preview=variable-cylinder&seed=616`. A build made with `vite build --mode tube-preview` also works with that same URL. Both the build mode and the query are required. A normal production build ignores the opt-in URL and does not contain this adapter. A preview-mode build without the opt-in also launches the ordinary game.

This is a world adapter, not a second game loop. The normal title and Launch button, speed/AGL HUD, keyboard, Customize, sound, pause/restart and Chase/Orbit/Cockpit are owned by the same game as before. The adapter keeps the jet/camera rig in that game's local tangent frame, transforms the distant view into the tube's physical frame, and maps camera floor and impact points back through the same rendered surface. The existing offscreen submission and worker lookahead are used; `&tileBuild=sync` disables only that preview worker. **Exit cylinder preview** deliberately returns to the standard game. Existing survey pages and offline downloads do not select the bridge.

`node scripts/cylinder-tube-title.mjs` builds both entries and verifies the real menu, 8× boost, views, pause/resume, new seed, exact visible water contact and exit. Stock title/flight pixels and HUD were identical across the two builds when not opted in. The 17 normal production output files were also unchanged byte-for-byte. This remains a local preview: the detailed belt is finite, the near-axis safety reserve still applies, and production approval/real-device performance is out of scope.

#### Staged title and restart preparation

The native preview now prepares the same 33 initial tiles in an ordered worker pipeline. The existing loader displays progress at intervals. The foreground activates one completed tile per task, and does not launch until the entire visible/collision window is ready. A known seed reuses its completed title world; a new seed freezes the departing flight and swaps in the replacement when ready. Further Launch/R input during the loader cannot start a second reseed. The old world stays intact until that swap, so a reseed can briefly hold the old and new windows together.

The queue stays bounded: at most one packet awaits foreground activation while the next is in flight or ready. If a worker request is unfulfilled after 1.8 seconds, that worker retires and the remaining tiles use the same synchronous builder, one tile per task. This is a deadline for waiting on a packet, not a total load-time guarantee. The normal game and both ready downloads are not changed.

`node scripts/cylinder-tube-warmup-profile.mjs` measures native cold and R reseed timing. To profile an earlier exact build, pass its output directory with `TUBE_WARMUP_DIST`; `TUBE_WARMUP_STALL=1` deliberately withholds worker jobs to exercise the deadline. In two cloud seed pairs, the longest cold task improved from 633 to 202 ms and 484 to 148 ms. The longest R task improved from 540 to 69 ms and 470 ms to no task at or over 50 ms. Total R waits were about 608/569 ms before and 741/582 ms after. The gain is responsiveness while waiting, not a faster guaranteed load or hardware FPS. First shader/mesh upload, peak memory, and real-device frame timing still need measurement before production.
