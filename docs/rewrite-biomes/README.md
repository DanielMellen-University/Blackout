# Step 5 biome playtest

The 24 km side basin has a continuous eastern shore, a perforated mountain, a sandstone arch, and an inner channel between staggered stacks. Across the seed-219 mineral boundary the folded beds recede and tilted crystal piers grow from the shelf. A transverse bore opens onto the far side of the ridge.

## Build and entry point

The 148 runtime and build inputs matched checkpoint 27 byte for byte. The full flight series used the same 26 preview files as the branch build from game-source tree `e34cda558e7c92830544f8c86b1efd1064d3368d`. Each file also matched its SHA-256 digest when served below `/Blackout/`. A fresh Chromium page opened the project URL without a query string or injected observer. Launch loaded the stream mesh worker and showed the flooded cavern. The production build selects the cylinder. See [the served manifest and Launch receipt](project-launch.json).

## Stock keyboard flight

Correctness replays delivered keydowns and keyups to the launched game on a 40 ms simulation clock. Drawing was enabled for captures. Distances below sum chords between browser observations 20 frames apart. AGL was independently compared with the actual collision triangles. Native-clock timing used separate runs.

| Route and camera | Sampled distance (km) | Simulated seconds | Peak (m/s) | Minimum AGL (m) | Ready crossings | Minimum lead (s) |
|---|---:|---:|---:|---:|---:|---:|
| boost / normal | 23.484 | 52.80 | 500.0 | 206.46 | 47 | 5.755 |
| cruise / normal | 23.489 | 87.80 | 300.0 | 206.25 | 47 | 8.015 |
| crystal / normal | 16.305 | 38.48 | 500.0 | 189.47 | 32 | 7.085 |
| gallery / normal | 17.070 | 52.12 | 500.0 | 38.69 | 31 | 6.882 |
| islands / cockpit | 23.908 | 62.32 | 500.0 | 205.71 | 47 | 6.314 |
| islands / normal | 23.908 | 62.32 | 500.0 | 205.71 | 47 | 5.743 |
| islands / orbit | 23.908 | 62.32 | 500.0 | 205.71 | 47 | 6.677 |
| islands / reference | 23.908 | 62.32 | 500.0 | 205.71 | 47 | 12.314 |
| return / normal | 44.989 | 143.44 | 500.0 | 205.71 | 86 | 6.220 |
| slalom / normal | 24.232 | 96.28 | 500.0 | 205.71 | 47 | 6.142 |
| slalom / transition | 24.232 | 96.28 | 500.0 | 205.71 | 47 | 6.895 |
| strike / normal | 16.448 | 38.76 | 500.0 | 115.17 | 33 | 6.057 |
| water / normal | 3.920 | 13.68 | 492.4 | 4.48 | 9 | 8.206 |

Seed 219 crossed both ends of the gradual transition, from axial z = 11.301 km to 17.301 km. The slalom ended at z = 17.636 km after climbing and descending between stack shoulders. It braked to 89.7 m/s. The transition replay photographed the approach at z = 11.272 km, the interior at 14.315 km and the far side at 17.636 km. The seed-57 crystal flight selected its seed through the URL. The default seed-219 Launch used no query. The gallery route turned across the ridge, passed through its bore, and emerged onto the far flank with at least 38.69 m AGL. Two deliberate impacts matched the independent swept-hull replay. The rock strike hit dry face 26072. The water dive hit wet face 13606 at the −340 m surface after 3.921 km and nine prepared slab crossings. Its last measured minimum AGL before impact was 4.475 m.

The return flight revisited 26 slab instances after eviction with matching signatures. Every completed keyboard run checked readiness before movement and recorded zero emergency synchronous builds and zero browser errors. The normal island run peaked at 97,318,736 tracked bytes and the extended-distance run at 146,316,830. Two worker slots reserved at most 8 MiB. The normal run’s largest packet was 1,191,770 bytes within its 4 MiB limit. Peak tracked bytes include CPU geometry, draw buffers, aperture storage and worker reservations. Browser and driver allocations fall outside this measurement. See [the route measurements](flights.json) and [the raw flight, tape and capture digests](raw-receipts.json).

## Gallery reveal

In the seed-219 keyboard flight, 15 sightlines measured the first terrain triangle across the middle of the pilot view. At frame 780, the nearest hit was 270 m away inside the bore. At frame 800, 0.8 simulated seconds later, all 15 lines reached at least 811 m. The aircraft had advanced from x = −1.738 km to −1.941 km through the ridge. This measures a sudden opening of the view during flight. The mineral province itself blends over 6 km. The rays use the recorded camera matrices, five normalized horizontal positions from −0.7 to 0.7 and three vertical positions from −0.4 to 0.4. See [the gallery measurements](gallery-reveal.json).

## Visibility and braking

At the widest chase view, four of 388,800 pixels above the HUD differed from the 14 km reference by more than six 8-bit levels in any RGB channel. Each of the three stock cameras showed both stack flanks and the clear slot 2.32 simulated seconds before braking. The sightline check projected both points with the actual terrain camera and intersected the rendered triangles. See [the nine-pose comparison](visibility.json) and [the camera measurements](camera-cues.json).

The return replay identified the silhouette from its submitted index count and its world transform. The paired 14 km run used identical positions and lens matrices. Every fifth worker reply during the normal handoff flight was delayed by 225 ms. Handoff samples are 20 game frames (0.8 simulated seconds) apart. The middle view is the first sampled full-detail draw. Rock edges and the water channel remained visible in both directions. The delayed run integrated 45.008 km and logged 3,626 checks before movement, 86 prepared crossings, 106 evictions and 26 matching reloads. Its shortest recorded readiness lead was 2.682 seconds. See [the two return-flight receipts](handoff-flights.json).

| Travel | Handoff phase | Frame | Target slab | Pixels differing by more than six levels / 388,800 |
|---|---|---:|---:|---:|
| out | before | 640 | 20 | 1 |
| out | during | 660 | 20 | 0 |
| out | after | 680 | 20 | 2 |
| back | before | 2940 | -1 | 1 |
| back | during | 2960 | -1 | 1 |
| back | after | 2980 | -1 | 1 |

See [the draw submissions and per-frame comparisons](handoffs.json).

## Native software timing

At 1920 × 1080 and device scale factor 1, Chromium recorded 60 consecutive frame intervals with SwiftShader, the normal clock and every draw enabled. Each run used seed 219, the chase camera and the same straight-ahead boost command after Launch. Exact paths and draw ranges are in [the profile measurements](software-profiles.json). The Step 4 row uses the regional network selected in the same development runtime. Compare it with the development biome rows. The two packaged preview rows form a separate pair. Iris Xe performance remains unmeasured.

| Configuration | Median interval (ms) | P95 (ms) | P99 (ms) | Maximum (ms) |
|---|---:|---:|---:|---:|
| step4 | 1649.9 | 4483.2 | 5933.0 | 5933.0 |
| normal-dev | 1749.9 | 7233.1 | 8033.1 | 8033.1 |
| reference-dev | 3449.8 | 10199.5 | 15832.7 | 15832.7 |
| normal | 1949.8 | 4649.8 | 6166.4 | 6166.4 |
| reference | 2700.0 | 10116.3 | 10849.6 | 10849.6 |

## Reproduction

Use Node 22 and the locked dependencies. Build the preview with `npm run build:biome-playtest`, then run `node scripts/biome-launch.mjs`. Build the extended reference with `npx vite build --mode biome-reference --outDir artifacts/terrain/biome-reference`.

Create a tape with `node scripts/biome-flight-tapes.mjs islands` and run `node scripts/biome-browser.mjs islands normal`. Repeat with the routes and modes listed above. For matched horizon frames, use the return tape with modes `swap` and `swap-reference`, then run `python3 scripts/biome-handoff-compare.py`. Native profiles use `node scripts/biome-profile.mjs <configuration>`. The [checkpoint matrix](checkpoints.json) records the tree and available verification evidence for each feature checkpoint.
