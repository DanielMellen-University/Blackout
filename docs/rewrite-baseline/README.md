# Terrain rewrite flight baseline

These short flights start at the production **Launch flight** button. The original game at `7bad7eea` used 160 m/s cruise and 320 m/s nitro. The second capture uses v0.16.1 at 300 and 500 m/s. The game still launches at approximately 35 m/s and accelerates.

| Flight and seed | Build | Frames | Frame interval p50 / p95 (ms) | Game callback p50 / p95 (ms) | Evidence |
|---|---|---:|---:|---:|---|
| cruise, 140659058 | before | 24 | 511.5 / 940.5 | 3.1 / 34 | [Image](before/cruise.jpg) · [Trace](before/cruise.json) |
| cruise, 140659058 | after | 24 | 740 / 1050.8 | 4.9 / 44.8 | [Image](after/cruise.jpg) · [Trace](after/cruise.json) |
| boost-brake, 8 | before | 47 | 563.1 / 1261.5 | 3.6 / 21.1 | [Image](before/boost-brake.jpg) · [Trace](before/boost-brake.json) |
| boost-brake, 8 | after | 42 | 616.5 / 1273 | 2.7 / 30.7 | [Image](after/boost-brake.jpg) · [Trace](after/boost-brake.json) |
| bank, 219 | before | 28 | 581.3 / 1284.3 | 3.1 / 38.4 | [Image](before/bank.jpg) · [Trace](before/bank.json) |
| bank, 219 | after | 25 | 585.4 / 1254.3 | 3.2 / 31 | [Image](after/bank.jpg) · [Trace](after/bank.json) |

The cruise fixture is an unsteered approach during initial acceleration. The second fixture climbs, boosts and brakes in a wide chamber. The third banks near an icy wall. Inputs trigger on the first rendered frame at or beyond each requested simulation time. The traces include the actual input times. Paint can vary between fresh browser contexts.

Chromium used SwiftShader with a 960 × 540 drawing buffer, all ordinary draw calls, and native animation-frame delivery. Each row records wall-clock frame interval and synchronous callback time. Callback time excludes asynchronous rendering. The game limits physics advancement during long frames, so the HUD can show lower speeds than the simulation. The short runs do not measure the target laptop. Hardware acceptance still requires Iris Xe or equivalent, 16 GB RAM and a 1920 × 1080 drawing buffer.

## Reproduce

Build with `npm run build`, then run `node scripts/rewrite-baseline.mjs` on Linux x64. The script serves the build on port 5358 and writes to `artifacts/terrain/rewrite-baseline`. Set `BASELINE_OUT` to preserve a separate run. To select one flight, append `cruise`, `boost-brake` or `bank`.

For the development comparison, start Vite on an available port other than 5173, then set `BASELINE_URL` to its URL with `?terrain=rewrite`. The optional development entry currently delegates to the existing generator. Normal development and production select the existing world.

## Next session

Step 2 builds the bounded fork in `rebuild/rewriteWorld.ts` and compares sparse volume blocks against swept shells with local volume patches. Use identical geometry and flight inputs for each representation. The movement tests in `tests/airframeScale.test.ts` and `tests/habitatDynamics.test.ts` independently check calibrated displacement in simulation time, speed limits, coast and braking.
