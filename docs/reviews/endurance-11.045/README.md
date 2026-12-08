# Endurance review 11.045

## The gap

Chunk 11.045 shipped a controlled 120-second foreground comparison on real
Chrome with the Intel GPU (matching 33.3 ms median frame intervals, no FPS
change claimed) and cold water-generation costs on seeds 1, 73 and 1337. Two
things from that chunk stayed unmeasured: a 15-minute endurance and memory
comparison, and a full seed-1337 long flight re-verified end to end. This
note records the repeatable harness built for that comparison. It does not
close the gap: the real 15-minute Chrome/Intel GPU comparison was NOT
measured here, and 11.045 is NOT marked complete on this point.

## The harness

No new flight runner was written. The existing runner
`scripts/review-endurance.mjs` already flies seeds 73, 1337 and 2026 with a
controls-only pilot (`scripts/browser-endurance-review.js`), sampling state
every 5 seconds and shooting chase and cockpit stills every minute. Its
`state()` already records `performance.memory.usedJSHeapSize` (JS heap, not
process memory or VRAM), renderer geometries/textures, and terrain streaming
stats. What was missing was the 15-minute memory analysis of that record,
so this batch adds one script:

- `scripts/summarize-endurance-memory.mjs` reads one per-seed flight JSON
  from the runner and validates it: seed 1337, at least 900 simulated
  seconds, no page errors, samples in time order, Free flight at pixel
  ratio 1, playing throughout, a usable heap reading on every sample, and
  the stills cadence (one chase and one cockpit still per minute mark, each
  sample within 12 seconds of its mark). It then writes
  `<seed>-memory-summary.json` with one row per minute of simulated flight
  (heap MB, geometries, textures, streaming stats) and heap start, end,
  peak, growth, and a least-squares slope in MB per minute. Rows are the
  scheduled minute marks only: a separate trailing sample after the last
  mark (for example at 901 s) is reported as `finalSample` and sets the end
  heap, but adds no row or still. The peak is taken from every validated
  sample, with `peakSeconds` and `peakBetweenMinuteRows`, so a spike between
  minute rows is reported.
- `scripts/summarize-endurance-memory.test.mjs` covers the summarizer with
  synthetic flight records: a complete 900-second flight, a short flight
  accepted only with `--min-seconds`, error/wrong-seed/missing-heap/stills
  rejections, and unreadable input exiting 2 without a stack trace.

There is no forced GC and no post-quiescence acceptance in this harness, so
its output is a trend record, not a leak test: a rising heap over one
flight does not prove a leak, and a flat heap does not prove there is none.

## How to run the real-browser pass

On the Intel laptop with real Chrome and the Intel GPU (the machine the
11.045 foreground comparison ran on), from the repo root:

```sh
# Terminal 1: serve the game the runner expects.
npx vite --port 5174 --strictPort
# Terminal 2: fly seed 1337 for 15 minutes.
FLIGHT_SEEDS=1337 FLIGHT_SECONDS=900 \
  node scripts/review-endurance.mjs docs/reviews/endurance-11.045/real
# Then summarize the flight record.
node scripts/summarize-endurance-memory.mjs docs/reviews/endurance-11.045/real/1337.json
```

The runner uses `PLAYWRIGHT_MODULE`, `CHROMIUM_PATH` and `REVIEW_URL`
(default `http://127.0.0.1:5174`) when set; without them it uses the
installed Playwright Chromium. Settings are fixed by the hook: Balanced
quality, 1280 by 720, pixel ratio 1, Free flight, seed 1337, start
`(18000, 35000)` heading east at 160 m/s. A complete record means
`final.seconds >= 900`, no errors, and 16 minute marks with 32 stills.
Repeat the pass on main and on the candidate and compare the two summaries;
run-to-run variation was larger than the version difference in the 120-second
comparison, so one pair does not establish a difference. No FPS change is
claimed from this harness.

## Baseline measured here

No flight was run here: no baseline numbers were measured on this VM, and
no headless smoke baseline exists. The first measured numbers for this
harness will come from the real-browser pass described above.

## What remains unverified

- The real 15-minute Chrome/Intel GPU endurance and memory comparison.
- A full seed-1337 long flight re-verified end to end on the real renderer.
- Attribution of the long hitches seen in the 120-second comparison.
- Any FPS claim. This harness records endurance and memory only.
