# Cavern release validation

Use an exact candidate checkout and Node 22. Run `npm ci`, `npm test`, `npm run build` and `npm run build:biome-playtest`. The optimized cavern bundle is in `dist-biome-playtest`. Verify the runtime entry point with `node scripts/biome-launch.mjs`. Inspect its Launch image and retain its served file digests.

## Hardware flight

Use hardware-accelerated stable Chrome on the agreed 16 GB Iris Xe or equivalent PC. Record the actual CPU, GPU, driver, installed RAM and channel configuration, and power mode. Set the display to 60 Hz, keep the browser visible throughout flight, and allow a 1920 × 1080 canvas. Use the same PC, power mode, seed, route and camera for baseline and candidate. Record the exact commit and package digest manifest for both.

Create a local JSON file with nonempty string fields `cpu`, `gpu`, `driver`, `memory`, `power`, `route`, and `buildCommit`. Describe the intended path and camera in `route`. For the baseline, run the same recorder against the exact baseline preview build, retaining its manifest separately.

Run `node scripts/release-flight-profile.mjs path/to/hardware.json`. It opens three fresh Chrome profiles in succession on loopback port 5358. Each starts the ordinary seed-219 Launch, records the cold start and allows 30 seconds of warmup before measuring ten minutes. Fly using the normal controls. Mark entry to the three-minute chamber with Alt+1, sudden reveal with Alt+2, dense fork with Alt+3, boost reversal with Alt+4 and mandatory squeeze with Alt+5. Mark the end of each section with Alt+0. Repeat the same route each round. Keep route notes with timings so a reviewer can check the labels against positions and input. Browser profiles start cold. OS file and driver caches can persist across rounds.

Run `node scripts/release-flight-summary.mjs path/to/round-1.json path/to/round-2.json path/to/round-3.json`. Inspect each section independently, including its actual duration, slow streaks, estimated missed refreshes and worst frame. Compare frames with worker backlog, install or upload counters, terrain submissions, geometry memory and sampled JS heap. Identify long intervals for which sampling cannot assign a cause. Preserve the input metadata, asset hashes and original timestamp arrays beside the summaries. A successful script exit records a flight. Acceptance requires review of the hardware identity, section coverage, sustained performance, flight correctness and visual evidence.

## Correctness and visibility

Use the fixed seeds, keyboard tapes and view poses in [the biome flight record](../rewrite-biomes/README.md). Check geometry determinism and seam normals, blocked exits and isolated cycles, validated continuation from every arrival, and delayed-worker reversals. Compare actual calibrated displacement at cruise and full boost, manual braking offsets, hull sweep contacts and impact faces. Inspect normal and extended-distance views before, through and after the reveal and the narrowest required turn in each locked camera. Record paths to screenshots and source tapes. Simulated tape clocks establish repeatability. Native frame timestamps establish pacing.

Keep the production cutover, legacy retirement, seed changes and release metadata gated on verified results and owner clearance.
