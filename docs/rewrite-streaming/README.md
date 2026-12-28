# Bounded regional streaming

Run Node 22, install the locked dependencies and start Vite on port 5358. Open [the streaming development flight](http://localhost:5358/?terrain=rewrite&network=regional&seed=219) and choose **Launch flight**. The [Step 3 bounded fixture](../rewrite-network/README.md) remains reproducible separately. Production Launch opens the cylinder.

## What the pilot can reach

The original three regions keep their calibrated passages and return arcs. Each new region reconstructs its arms from a fixed, seeded three-region repair neighborhood. The new through passages continue beyond both original ends. Every sixth boundary has an elevated third collar; the upper and overhead passages share horizontal coordinates and have a solid wall between them. Routes preserve directed aperture history across boundaries, turns and eviction.

Each 512 m slab includes all lateral branches. Ownership on a shared slab face is independent of arrival direction. Neighbor fields contribute to the same lattice plane and its normals. Vertex coordinates are local to the slab to preserve contact precision on long journeys. A test rebuilds a surface more than a million kilometres from Launch.

The scheduler ranks slabs by a lower bound on time to arrival at 500 m/s. It holds collision coverage on both sides of the aircraft, including every exit in each slab, then fills the 6.5 km visibility window in either direction. Each frame checks the next 64 m on both sides before physics. This covers 40 m of full-nitro travel in the existing maximum 80 ms step plus hull clearance. The speed, attitude integrator, manual controls and 16 m calibration are shared with the production flight. Four recently used slabs can remain outside the window for reversals. Fine mineral shading fades in after visible coverage and recedes under pressure.

## Flight results

The offline harness authored keyboard tapes against the stock integrator and checked a 50 m clearance sphere along each successful movement. Chromium replayed the key events from the game’s Launch button. The harness deliberately failed one actual worker request and held selected genuine replies for 2.3 seconds. A real reply from before a keyboard restart was delivered after the new epoch started and was rejected. Images were captured separately from native frame timings.

| Calibrated flight | Distance | Peak from browser positions | Minimum downward clearance in oracle | Largest sampled browser AGL difference | Reordered deliveries | Emergency builds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| [Remote overhead fork](boost-middle.json) | 43.144 km | 500 m/s | 188.71 m | 0.000161 m | 26 | 0 |
| [Late upper-to-overhead switch](late-switch.json) | 43.301 km | 300 m/s | 187.79 m | 0.000255 m | 17 | 0 |
| [Two cruise circuits](cruise-circuit.json) | 85.385 km | 300 m/s | 192.79 m | 0.000046 m | 31 | 0 |
| [Full-nitro return circuit](boost-turn.json) | 43.844 km | 500 m/s | 192.47 m | 0.000069 m | 16 | 0 |

The late switch held the upper target until 370 m before the nominal third mouth. The browser crossed from region 3’s front middle passage into region 4’s back middle passage. Both circuit tapes traversed the front and back return passages in opposite directions. Each browser endpoint matched the independently replayed endpoint to within 0.01 m. These are measured lines and timings. The Step 3 lower reverse tape still has its recorded 80 ms failure case.

The raw flight reports record request, worker start and finish, reply, application delivery, ready and first observed slab-entry timestamps. Each pre-movement check verifies attached geometry and a collision index for the full reachable movement. Every entry also checks that the slab was covered in the preceding step. The shortest measured lead after initial entry was 4.395 s in the full-nitro return and 10.400 s in the remote-fork boost. The longest measured request-to-ready time across the ordinary runs was 4.712 s. The reported entry lead is the time between installation and the first observation inside the slab; an entry can occur within the preceding 40 ms replay frame. [Verification totals and route identities](verification.json).

## Rendered and contact surfaces

The [approach](views/boost-middle-approach.jpg) shows the slate and banded fork walls. The [remote fork](views/boost-middle-fork.jpg) shows the elevated exit, with a second passage beneath it. The [before](views/boost-middle-before.jpg) and [after](views/boost-middle-after.jpg) views straddle the region boundary. Compare the [reload](views/reload.jpg), [cruise reversal](views/cruise-circuit-reversal.jpg), [revisited return](views/cruise-circuit-return.jpg), [full-nitro reversal](views/boost-turn-reversal.jpg) and [late choice](views/late-switch-fork.jpg). All images in [views](views/) came from the actual game camera.

The reference extended the loaded horizon to the camera’s 14 km far plane and disabled mesh frustum culling. The fixed-seed comparison checks decoded screenshots from the two runs, with separate counts for terrain/aircraft and the HUD. All four fork views, the full-nitro reversal and the revisited return matched outside the HUD. The full-nitro loop approach differed at two nonadjacent terrain pixels out of 518,400, at (486, 209) and (508, 209). Both runs showed rock at both pixels; the largest channel difference was 13 out of 255. Exact color agreement at this pose remains open. The [normal PNG](comparison/boost-turn-approach.png) and [reference PNG](comparison/return-reference-approach.png) preserve the original pixels for inspection. See the [fork reference](reference.json), [return reference](return-reference.json) and the per-view differences in [verification.json](verification.json).

The [wing approach](views/wing-approach.jpg) and [impact](views/wing-contact.jpg) came from a separate deliberate strike. Hull sample 9 selected rendered face 8801 of slab −10 on frame 172. The browser contact point was 0.000000814 m from the reference point and 0.000000296 m from the triangle. [Contact evidence](wing-contact.json).

## Memory, latency and frame delivery

Two reusable workers reserve up to 4 MiB apiece. The ready queue has a 12 MiB ceiling and charges transferred backing-store bytes. The 144 MiB resident ceiling covers owned CPU geometry, packed collision cells, aperture contours, material flags, draw indices and estimated GPU vertex/index storage. Eviction releases draw geometries and the source geometry. The resident accounting excludes worker construction scratch, JavaScript object overhead and driver allocations. Device VRAM and total browser memory remain unmeasured.

In the 43.144 km boost run, the simultaneous tracked peak was **38,202,142 bytes**, consisting of an 8,388,608-byte active reservation, zero ready bytes at that instant, 17,753,678 owned CPU bytes and 12,059,856 estimated GPU bytes. The independent ready-queue high-water mark was 752,746 bytes. Peak resident geometry was 420,308 triangles. Across the four ordinary flight runs, the largest transferred packet was 551,568 bytes. Maximum measured worker build and main-thread installation times were 1,652.1 ms and 38 ms. The longest request-to-ready times, injected delays and individual job timings are in the reports.

The two cruise circuits reached the same sampled resident peak of **30,416,076 bytes**, with 137 cumulative evictions. The replay found 62 sampled returns to a previously observed slab with a different request serial and matching geometry signature. The full-nitro circuit found another 20. The raw data includes counts over time; boundedness follows from the configured ceilings as well as the observed circuits.

The separate native-clock run submitted normal WebGL draws at **1920 × 1080** on cloud SwiftShader. Across 60 intervals the median was **666.7 ms**, p95 **1,566.6 ms** and maximum **2,766.5 ms**. There were 5,082 draw submissions and 52 intervals above 16.67 ms. Three measured buffer-submission calls supplied 29,376 bytes; their CPU duration was below the sampled timer resolution. GPU completion time was unavailable. The highest resident high-water mark in this profile was 26,616,442 bytes, below the 136 MiB threshold for the later under-pressure detail change. That branch was inactive throughout the profile. Step 3’s previous software profile measured 1,045.5 ms median and 3,990.1 ms p95 with a different replay clock. **60 FPS on Iris Xe hardware remains unverified.** [Native intervals, drawing buffer, driver and browser data](native-profile.json).

## Failed stress run and limits

An early diagnostic advanced ten 40 ms simulation steps for each 30 ms wall-clock wait while workers ran in real time. It recorded 19 synchronous recovery builds across 84 observed slab entries. At the remote fork the attached near surface still supported collision, but too little visible geometry ahead left most of the view blank. The worker pool now reuses both module workers. Calibrated wall-clock flights recorded zero emergency builds, including the injected failed request and delayed deliveries. The original diagnostic inputs exceeded the tested sustained streaming rate; this evidence does not establish uninterrupted distant rendering during arbitrary worker outages. The four calibrated runs follow the regional passage network. The proposed 18, 36 and 54 km single-chamber inland-sea comparison remains unmeasured. The original diagnostic screenshots were lost when cloud scratch reverted. The committed images document the repaired, calibrated runs.

## Reproduce

1. Run `node scripts/stream-replay.mjs` to generate the four independent keyboard tapes under `artifacts/terrain/step4-tapes`.
2. Run `node scripts/stream-browser.mjs` on port 5371 for the ordinary and reference flights. It writes the live reports and JPEGs here, with comparison PNGs under `artifacts/terrain/step4-browser`.
3. Run `node scripts/stream-strike.mjs` on port 5373. Run `python scripts/stream-evidence.py` with Pillow to check the routes, buffer metrics and screenshot differences.
4. In isolation, run `node scripts/stream-profile.mjs` on port 5372. It records the native browser clock and forwards every WebGL draw.
5. Run `npm test`, `npm run build` and `npm run cylinder:smoke`. The build includes release metadata validation and TypeScript. The [snapshot ledger](snapshots.json) identifies the commit, tree, full-suite counts, version check, TypeScript check and build for each of the first 24 commits. Eight have successful Actions logs. The remaining sixteen have independent Node 22.24.0 replays from clean archives of their exact trees using the unchanged locked dependencies. The [compressed transcripts](snapshot-logs/) retain the commands, exit codes and complete output. The ledger also records which original Actions runs were cancelled by later pushes. [Production Launch smoke](snapshot-logs/24-production-smoke.txt) passed on the 24th tree. All new streaming test files report their names in the CI log. Snapshot 18’s subject repeats snapshot 20’s; its tree contains the fitted-aperture accounting and worker packet limit.

[Feature PR #90](https://github.com/DanielMellen-University/Blackout/pull/90) contains the sequential feature history for BK-002.
