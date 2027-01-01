# Cavern release validation

Use an exact candidate checkout and Node 22. Run `npm ci`, `npm test`, `npm run build` and `npm run build:biome-playtest`. The optimized cavern bundle is in `dist-biome-playtest`. Verify the runtime entry point with `node scripts/biome-launch.mjs`. Inspect its Launch image and retain its served file digests.

## Hardware flight

Use hardware-accelerated stable Chrome on the agreed 16 GB Iris Xe or equivalent PC. Record the actual CPU, GPU, driver, installed RAM and channel configuration, and power mode. Set the display to 60 Hz, keep the browser visible throughout flight, and allow a 1920 × 1080 canvas. Use the same PC, power mode, seed, route and camera for baseline and candidate. Record the exact commit and package digest manifest for both.

Build the baseline and candidate from the two game commits in [the pinned manifests](builds.json). Run the uninstrumented Launch check in each game checkout. Run the recorder from the latest draft checkout for both builds. Set `BLACKOUT_PROFILE_DIST` to the absolute path of the selected build's `dist-biome-playtest` directory for each command. The default is the current checkout's build. Each capture verifies all 26 local and HTTP-served files.

Create one machine JSON file per role. Set `role` to `baseline` or `candidate`, `buildCommit` to the matching full commit, `route` to `seed219-cavern-circuit`, and numeric `memoryGiB` to 16. Record `cpu`, `gpu`, `driver`, `memory` configuration and `power` mode as strings. Set `expectedRenderer` to the exact unmasked ANGLE renderer for the reference machine, available in Chrome's GPU diagnostics. A reviewer confirms that the machine qualifies as Iris Xe or equivalent integrated graphics.

### Short rehearsal

On the reference PC run `node scripts/release-flight-profile.mjs --rehearse machine.json` once per role. The recorder opens an ordinary seed-219 Launch in a fresh Chrome profile. It calibrates idle refresh, holds Shift, enters the chamber marker with Alt+1, then releases Shift and closes the marker with Alt+0. It checks positions, camera, key transitions, focus and drawing buffer against the timestamped samples. Keep the resulting round JSON files. Set `rehearsals.baseline` and `rehearsals.candidate` in each machine JSON to their respective paths. To exercise the instrument in cloud Chromium, use `--software-rehearsal baseline` and `--software-rehearsal candidate`. Software files are diagnostic evidence.

### Full flight

Run `node scripts/release-flight-profile.mjs machine.json` for each role. Each run starts three fresh browser profiles on loopback port 5358. Fly manually in chase view. Each cold launch includes 30 seconds of warmup, then at least ten minutes of measured flight. Browser storage starts empty. OS and driver caches may persist. Record the section entry keys below while inside the indicated landmark and close each section with Alt+0 before leaving it. Use at least two sampled positions in each section. Keep the chamber marked long enough to enclose 180 seconds of sampled simulation time.

| Key | Seed-219 section | Required flight evidence |
| --- | --- | --- |
| Alt+1 | Launch basin, axial −6 to +18 km | Sustained moving flight for three minutes inside the chamber |
| Alt+2 | Transverse gallery around z = 5.2 km | Mark inside the bore before x = −1.76 km and fly west past x = −1.94 km |
| Alt+3 | Upper middle fork around z = 24 km | Cross z = 24 km through the middle collar between regions 3 and 4 |
| Alt+4 | Turn pocket at z = 14.8–16.6 km | Show a held boost input and travel in both axial directions |
| Alt+5 | Slalom slot at z = 9.9–13.9 km | Start braking on approach (the reference tape begins near z = 8.1 km). Mark inside the section, continue braking and pass the slot near x = −1.385 km, y = 52 m at z = 11.08 km |

The chamber fixture spans 24 km. A three-minute stay or circuit does not prove a 54 km direct crossing. The slalom is a required line in this profile. Review geometric passability and whether a route forces the squeeze separately.

Run `node scripts/release-flight-series.mjs baseline-rehearsal.json candidate-rehearsal.json baseline-round-1.json baseline-round-2.json baseline-round-3.json candidate-round-1.json candidate-round-2.json candidate-round-3.json`. The comparison validates the two rehearsals and six independent cold launches. Each round includes per-section median, p95, p99, worst interval, slow streaks and estimated missed 60 Hz refreshes. Inspect positions and controls, upload counters, worker backlog and memory alongside the slowest sections. rAF measures browser frame pacing. Direct GPU timing and attribution require separate measurements. A validated receipt establishes evidence integrity; the performance and release decision still requires review.

## Correctness and visibility

Use the fixed seeds, keyboard tapes and view poses in [the biome flight record](../rewrite-biomes/README.md). Check geometry determinism and seam normals, blocked exits and isolated cycles, validated continuation from every arrival, and delayed-worker reversals. Compare actual calibrated displacement at cruise and full boost, manual braking offsets, hull sweep contacts and impact faces. Inspect normal and extended-distance views before, through and after the reveal and the narrowest required turn in each locked camera. Record paths to screenshots and source tapes. Simulated tape clocks establish repeatability. Native frame timestamps establish pacing.

Keep the production cutover, legacy retirement, seed changes and release metadata gated on verified results and owner clearance.

### Brake handoff comparison

Run `node scripts/biome-flight-tapes.mjs islands` and `node scripts/biome-browser.mjs islands brake-delivery`. The replay saves the actual arrival first. It then holds the pilot and camera fixed, confirms foreground slabs 18–23 are ready, and releases slabs 24–27 individually. The cockpit and orbit variants are `brake-delivery-cockpit` and `brake-delivery-orbit`. Generate the corresponding unculled views with `reference`, `reference-cockpit` and `reference-orbit`. Compare a capture and its matching reference directory with `python3 scripts/biome-brake-compare.py CAPTURE REFERENCE`. Compare like resident sets at each release and inspect the separate arrival image for lag. The replay uses a simulated clock. Use the normal-clock hardware protocol above for frame pacing.
