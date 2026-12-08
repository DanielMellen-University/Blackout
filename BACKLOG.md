# Blackout backlog

Ranked work list. Work from the top without asking what to do next. One
item = one feature PR, 10 to 30 small real commits, each building and
passing tests. Merge with a normal merge commit the same day CI is green.
Never squash or rebase-merge. Author every commit as
113362200+DanielMellen-University@users.noreply.github.com.

Current release: v0.13.0. Roadmap chunk: 11.045.

## 1. Fix the smallPonds 5 s timeout flake (board task D0177)

The smallPonds hydrology test fails intermittently on main and on PR
branches (main run 44934030661, Nov 21; PR #21 attempt 1). Find why the
test is slow or nondeterministic and make it fast and deterministic by
fixing the test setup or the slow code path. Do not just raise the
timeout.

Done when: three consecutive green Verify runs on the branch, the test's
runtime is reported before and after, and no water generation hash
changes.

## 2. Verify the seed-1337 long-flight performance fix on a full flight

The seed-1337 long-flight performance fix from 11.045 is not verified on
a full flight yet. Fly the full route and record frame intervals and
sampled heap.

Done when: a full seed-1337 flight completes with frame intervals and
sampled heap reported, and any interval over 100 ms is called out.

## 3. 15-minute foreground endurance and memory comparison (11.045)

A 15-minute foreground endurance and memory comparison remains
unmeasured. Run main against the 11.045 change on real Chrome with the
Intel GPU over the same route, as the 11.045 foreground review did.

Done when: paired runs are recorded with median frame time and sampled
heap for both versions, and the comparison is written up in a review
note under docs/reviews/.

## 4. Re-verify the 10.989 frame-spike result and full seed-1337 endurance after 11.043

SwiftShader flight attempts stayed incomplete in 11.043, so the 10.989
frame-spike result and the full seed-1337 endurance were never
re-verified after the cold review-pilot look-ahead deferral.

Done when: the 10.989 comparison is re-run and the seed-1337 endurance
flight completes, with frame-spike counts and heap reported against the
retained 10.990 evidence.

## 5. Make the hydrology snapshot tests pass on Node 24, or document the pin

A few hydrology snapshot tests hash generated geometry, and newer Node
releases round some math differently, so those hashes can fail locally
on Node 24 while CI (Node 22) passes.

Done when: `npm test` is green on Node 24 locally with no hash change
on Node 22, or the README states the Node 22-only requirement and why.

## 6. Manual replay feel for Perfect Line (needs a human flight)

The capture-free corridor run finishes airborne in 84.05 s, but manual
replay feel remains unverified (11.000). This needs a person flying it,
not a sandbox run.

Done when: a human flies Perfect Line with production controls and
reports handling, gate readability, and retry feel, or Daniel says to
skip it.

## 7. Real-browser flight and player-device audio/frame measurement (needs a device)

A real browser flight and measured player-device audio or frame
performance were not available in the sandbox (11.042). This needs a
player device, not a sandbox run.

Done when: a flight on a player device records frame intervals, sampled
heap, and audio behaviour, or Daniel says to skip it.

## 8. Terrain-directed valley and ridge routing (needs Daniel's decision)

Gate routes are still horizontal lines (11.015/11.016). Terrain-directed
valley and ridge routing is incomplete, and it needs Daniel to choose
how much the existing horizontal line may bend within its bounds to seek
valleys and ridges while keeping gate spacing, the 75-degree turn limit,
and theme features.

Done when: Daniel picks the bend limits, then a PR implements routing
within them with route proofs on seeds 42, 1337, and 9001.

## 9. Gameplay overhaul scope 10.994 (plan only, needs Daniel's choices)

The docs-only overhaul scope (progression, scoring, mission flow, hard
limits, phase costs, risks, A/B/C choices) is published and awaiting
Daniel's choices. No implementation is approved.

Done when: Daniel picks a direction and approves a phase, then that
phase becomes its own ranked item here.

## 10. Inspect and compare Ridge relay replays offline

Turn existing replay exports into a debrief that shows where two flights
gained or lost time and points. Use the same checksum validation and
scoring as the replay verifier.

Done when the Node command inspects one export or compares two, reports stage and gate differences in text, JSON and standalone HTML, and automated fixtures cover valid, corrupt and different-route exports.

## 11. Fix endurance memory summaries for trailing samples and off-minute peaks

Keep screenshot validation tied to scheduled minute marks, even when the
report includes a separate final sample. Calculate the sampled heap peak
from all validated samples, not just the rows displayed in the report.

Done when: a synthetic flight with scheduled samples through 900 s,
32 minute-marker stills, and a separate 901 s sample produces a report;
a heap spike between minute rows is reported; and malformed screenshot
cadence still fails in the existing Node test suite.

## 12. Export gate route preflight reports

Add an offline course-and-seed report for generated missions. Read the
actual route and report the runway or airborne start, gate positions,
leg lengths, heading changes and terrain clearance.

Done when a command resolves a course and seed, emits a deterministic JSON report, and flags a supplied route that violates the existing gate limits.

## 13. Back up and restore pilot records

Create a versioned export for ordinary mission records, favorites and
recent courses. Preview and validate the import before storing it, and
merge repeated records with the same ranking rules as a mission finish.

Done when a backup round-trips through empty storage, older backups preserve better local records, and rejected imports leave the saved data intact.

## 14. Preview the Daily challenge calendar offline

Resolve Daily challenge for a UTC date or bounded date range. Show the
resolved course, world seed and replay link through the same rotation
used by the flight plan.

Done when a command lists the exact challenges for a supplied UTC range and fixtures verify leap day, midnight rollover and replay-link resolution.

## 15. Export local waterway connectivity surveys

Produce a bounded survey for a world seed and catchment coordinates.
List lake outlets, downstream links, terminal basins and road crossings
from existing generation data so a connection can be traced offline.

Done when a command exports a deterministic survey, labels links that leave the selected bounds, and fixtures cover a lake outlet and a terminal basin.

## Parked: do not start

- Vegetation (trees, rocks, natural props) is removed and development is
  paused. Do not restore or develop it unless explicitly requested
  (AGENTS.md, ROADMAP.md).
- Roadmap items 12 and 13 stay parked (11.043).
- Weekly and Monthly modes stay hidden from browsing.
