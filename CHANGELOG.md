# Changelog

## Unreleased

- The Node 22 pin is now test-enforced in CI: the suite asserts the README documents the Node 22-only requirement and why hydrology snapshot hashes can differ on newer Node majors (Blackout backlog item 5).

- Recent courses keep to a one-entry limit, the render quality setting recovers when browser storage is blocked, partial roll progress clears once the stunt budget is spent, and a malformed review resolution ratio is ignored. The next legend rank goal now names its 7 legend courses. The live HUD budget check matches whole id attributes. Test coverage is extended across menus, input, audio cues, contact limits, radar, nitro, ghosts, Ops replay periods and course mastery labels. Camera, flight plan cards, route lines and landing rules are unchanged.

## v0.13.0 - 2026-11-22

### For players

**Missions and scoring.** Gated runs are lines of 8 to 20 gates, 0.8 to 2.5 km apart, through valleys and over ridges. You start in the air on the first gate and finish in the air at the last gate. The score is time, plus bonuses for flying low, staying close to the terrain and carrying speed. The results screen shows that breakdown. Ridge relay is a three-stage operation: ingress, then a valley or ridge transit, then a conserve or commit egress. It stays off the flight plan unless the page is opened with `?dev=operation`.

**Terrain and water.** The worlds are desert, mountain valley, coast, volcanic and inland waterway. Rivers and lakes share fitted shores: lake banks flare into river mouths, and distant sea coasts no longer stair-step where coarse terrain meets flat water.

**Performance.** Cold hydrology work is split into smaller steps so a long look-ahead does not run as one slice. The seed 1337 long-flight fix is not verified on a full flight. No FPS change is claimed.

**Removed features.** Scored runs no longer return to a runway or grade a landing. Landing Ace, Approach Ace and the Butter Landing contract are retired. The flight-warning strip, blackout and redout veils, and trees, rocks and other natural props are removed. Free flight can still take off and land.

### Ship

- **11.045** Clip sea triangles against the drawn terrain bed to remove far coast stair-steps, with hydrology hashes unchanged. Record cold water generation costs on seeds 1, 73 and 1337 (no safe reduction found) and a repeatable controlled foreground comparison on the Intel GPU: matching 33.3 ms median frame intervals and run to run variation larger than the version difference. No FPS change is claimed. See [water review 11.045](docs/reviews/water-11.045/README.md).

- **11.044** Flare lake shore contours into joined river mouths and remove the seed-73 pond outlet strip in generation, with one shared shoreline for water, carving and collision. Two regional drainage hashes advance for the intended change. Cold seed-73 regional generation CPU rises from 112 to 174 ms median; the fit is split into cooperative steps so the largest step stays at 6.3 ms. No FPS change is claimed. See [water review](docs/water-surface-review.md).

- **11.043** Defer cold review-pilot look-ahead surveys through the existing cooperative hydrology iterator, once per rendered frame. The seed-1337 catchment, three terrain/water payloads and 15 mission recipes retain matching hashes. On an Intel Core i5-1135G7 laptop, the median largest CPU slice falls from 46.10 to 2.40 ms in Node and from 41.15 to 5.65 ms in an isolated browser check; browser total CPU rises. SwiftShader flight attempts remain incomplete, so the 10.989 frame-spike result and full seed-1337 endurance are not re-verified. No FPS gain is claimed. Budgets, physics, scoring, controls, replay and saved data are unchanged. Items 12 and 13 stay parked. See [performance review](docs/reviews/performance-11.043/README.md).

- **11.042** Route Ridge relay engine and nitro audio through the existing mixer using the stepped aircraft's throttle, resolved power, boost and speed. Resume audio on the opening gesture, keep live operation audio audible without a scene flight, and use the stepped burner flag for nitro on/off cues. Warm ingress in one non-overlapping quadtree plan with extra corridor refinement and player-distance mesh density. Worker limits and streaming budgets, including the 16-upload cap, are unchanged. No replay, scoring, physics, controls or audio assets changed. Focused tests pass; a real browser flight was not available in this sandbox. See [operation follow-up](docs/reviews/operation-11.042/README.md).

- **11.041** Harden shipped operation replays with precise escaped field paths, 16 MiB UTF-8 and 32-level JSON limits, stable export records, bounded CLI file reads and clearer usage/read/validation errors. Keep saved replay samples paired with their completed result. Keep the newest saved history, validate stored trace samples and restore the surrounding world pad after model harness flights. Add boundary/checksum regression coverage, explicit skips for unavailable Git archive reads and deterministic cockpit pacing tests. See [replay follow-ups](docs/reviews/operation-11.040/README.md#follow-ups-11041).

- **11.040** Export one completed Ridge relay as versioned JSON and import it for deterministic verification outside the browser session. Strict validation checks samples, ordering and a canonical-content checksum before the existing scorer compares the claimed stage and total scores. Add a pure replay summary, a session export method and `npm run verify:operation -- <file>`. The checked-in seed-42 model replay verifies at 61,472 gold. Flight, cockpit, controls and existing results are unchanged. See [replay file review](docs/reviews/operation-11.040/README.md).

- **11.039** Fly the ridge relay from the cockpit camera. Ingress, transit and egress use the existing flight scene, with the stage HUD over the view and the gates and briefed altitude band drawn in the world. Stick, gamepad and model stay available. The measured stage score is unchanged: on seed 42 the model still scores valley then commit 61,472 (gold, 28.850 s). With `?dev=operation`, the flight plan launches it, and the featured row and the 82-course catalog stay unchanged. A headless SwiftShader pass rendered at about 8 frames per second. See [operation review](docs/reviews/operation-11.039/README.md).

- **11.038** Fly the ridge relay on the stick or leave the model on the controls. Stick mode is W/S pitch, A/D roll, Q/E rudder, Shift/Ctrl power and Space nitro, with the same axes on a standard gamepad. Each stage measures path deviation, altitude error, speed against the briefed window, fuel burned and nitro used, and those measurements are part of the stage score. The results screen lists every stage. With `?dev=operation`, the flight plan still launches Ridge relay and the featured row and the 82-course catalog stay unchanged. On seed 42 the model scores valley/commit 61,472 (gold, 28.850 s, peak 762.747 m/s) and ridge/conserve 42,947 (bronze, 37.733 s, minimum clearance 188.326 m). Those times are simulated flight seconds, not FPS. See [operation review](docs/reviews/operation-11.038/README.md).

- **11.037** Add the ridge relay, one three-stage operation that finishes in the air. Ingress, transit and egress stay in that order. Valley or ridge is chosen after ingress and changes the transit altitude, time allowance and flying weights. Conserve or commit is chosen after transit; commit lights nitro on egress. A valley transit that stays at or under 160 m clearance and a commit egress that peaks at or above 320 m/s earn bonuses. Progress, the best result and a sample transcript are saved and the transcript replays to the same score. With `?dev=operation`, the flight plan launches Ridge relay: the stage HUD flies each leg, then asks for valley or ridge and for conserve or commit. Results show the score, medal and best, and replay plays the saved transcript. The featured row and the 82-course catalog stay unchanged. On seed 42 the CPU flight model scores valley/commit 48,516 (gold, 28.850 s, peak 762.747 m/s) and ridge/conserve 30,550 (bronze, 37.733 s, minimum clearance 188.326 m). Those times are simulated flight seconds, not FPS. See [operation review](docs/reviews/operation-11.037/README.md).

- **11.036** Share one world-local Waterway drainage recipe across catchments. A worker tile clones the terrain profile and drops the catchment map; the recipe, lake shore and river surfaces stay when the seed and drainage inputs match, and each catchment keeps its own reach bins. Seed, phase and dry changes still drop it. On this machine, an ABBA CPU build of six near tiles kept byte-identical geometry and cut the conventional median by about 30–41% for seeds 42, 1337 and 9001. That is tile CPU time, not FPS. Seed 9001's cold-start maximum still jumps around between passes.

- **11.035** Make `smoothstep` a hard step for equal edges instead of returning NaN. Add unit tests for terrain, water and hydrology helpers (noise and seeds, tile layout and build priority, edge joins, ground and ops pad caches, coastal relief and coast fields, water body naming, basin distance and bounds, shore bed corrections, river surface caching, worker payloads, the Waterway lake, hydrology bounds guards and reseeds). Document catchments, reach bins, river surfaces, grid budgets and tile units in code; summarise terrain streaming in the overview and performance notes; list the water model's tests and record the 11.034 needle skip in the water review; link both notes from the README.

- **11.034** Skip river ribbon triangles under 2 mm tall left by clipping at lake mouths and tile edges, so they cannot rasterise as stray facing slivers. Add a unit test for the threshold.

- **11.033** Widen and dim the far water sun highlight (roughness floor 0.2 to 0.36 from 1.8 to 6 km) so lakes stop clipping to a pure-white blob from altitude. Add a drawn-mesh sliver test for the seed-73 wetland pond, list open water issues at the top of the water review, and trace the thin pond outlet land strip to an outlet route hugging its shore.

- **11.032** Cull generated lakes in hydrology sampling with their exact bounds box (identical output, small speedup within noise) and test that shore radii stay inside it. Document how to reproduce water review stills and the rejected near-tile shore probe trial (+18% build cost for 3 cm pokes).

- **11.031** River mouths and far freshwater: carry river depth onto lake shore vertices across a mouth so they stop painting pale streaks; give far rivers and lakes one shared mid-depth tone and a small sky floor so they stop reading flat navy from altitude without a seam at mouths; rebuild the water base normal from world up so sub-metre slivers stop sparkling white; merge shore ring points closer than 0.5 m (seed-73 wetland pond ring 743 to 659 points). New tests cover shore chords, the bed profile, river depth queries, optical depth, ring order and lake level queries, plus a shader declaration guard. Docs: water review sections for 11.030 and 11.031 with stills, performance notes, project overview, Node 22 note and `.nvmrc`. The angular river-to-lake bank remains open.

- **11.030** Lake polish: shade lake depth from the carved bed profile; add a short drop-off lip and denser, cell-scaled shoreline probes so near, mid and far terrain stays under lake water instead of showing a dashed bank; give the Waterway lake one exact shoreline shared by water, carving and collision (removes its thin dry line); refine large lake shores to chords near 150 m; skip lake fan triangles outside a water tile before clipping (about 19% faster lake water builds). Add lake depth and shoreline fit regression tests.

- **11.029** Keep curved river banks in streaming queries, follow curves with flow shading, clear terrain over narrow rivers between grid vertices, clip lake crossings at triangle edges, and make Waterway lake joins and span tangents consistent across queries.

- **11.028** Grade tapered river ends downhill and align tapered ends and mouth extensions with their curved endpoint directions. Add geometry regression tests.

- **11.027** Lock the orbit view directly behind the jet: it follows the jet's heading every frame with no lag (0 degrees off the tail through A/D turns), keeping its pitch, level horizon and eased zoom. Remove the 11.026 far chase yaw easing so chase is rigid behind the jet at every wheel zoom, matching 11.025. Cockpit is unchanged.
- **11.026** Smooth A/D yaw in the furthest zoomed-out chase view: past the default 14 m wheel distance the rig's heading eases behind the jet (frame-rate independent damp at 4/s, blending to full at the 24 m maximum) instead of locking rigidly; pitch and Q/E roll stay rigid. The default middle view, orbit and cockpit are byte-for-byte unchanged. The first attempt (orbit following heading) is reverted. Lock the Flight Plan featured row to exactly Free flight, Training orbit and Daily challenge (comment, AGENTS.md rule and test); main already showed only these three since 11.001.
- **11.025** Start score revision s2 so gated runs scored under the 11.024 rules get fresh best scores, history, ghosts and retention. s1 records are kept (no deletion or migration) and shown read-only in the existing historical label as S1 SCORE. Free flight is unchanged.
- **11.024** Gated-run tuning from proof data (8 courses x 6 seeds): time allowance is gate 1 to the last gate at 160 m/s (was 45 s plus runway legs at 150 m/s; the proof pilot's time score falls from 75,000 to about 71,100-71,600); terrain proximity reaches zero at 1.25 x the median gate clearance, clamped 100-400 m (was a fixed 100 m; flying the gate line now earns 1,271-2,182); SPEED RUN target is max(48, 5.5 s per gate) (was 53 + 3 s per gate); PRECISION CHAIN (three gates in a row at gate-centre quality 0.82, about 10 m) is assigned to about a third of new gated missions. Free flight: a touchdown that starts airborne lands anywhere in the grounded envelope, so LANDED shows for every sink rate from 0.5 to 6 m/s (was 20-60%). Gated runs still never announce LANDED.
- **11.023** Tune terrain bending: reduce the Mountain valley and Volcanic straight-line penalty from 0.05 to 0.005 m height per metre of bend while keeping the 160 m maximum; Training orbit prefers 11 gates and retains its 11–14 gate routes. Separate changed route records. Free flight is unchanged.

- **11.022** Add r9 proof flights for every theme, flown-route spacing and bending, Waterway river and lake, Daily determinism and Free flight landing; announce LANDED only in Free flight. Free flight is otherwise unchanged.
- **11.021** Match gated-run copy to airborne starts and finishes (DEADSTICK, engine-out banner, course descriptions, Training orbit, flight manual, README, overview) and remove the unused return-fuel HUD row. Free flight is unchanged.
- **11.020** Drop the runway alignment contract and stale approach lines from gated runs; space generated gates 0.8 to 2.5 km apart (8 to 20 per route) and bend routes gently toward lower ground. Free flight is unchanged.
- **11.019** Score gated runs on time and flying bonuses, show the breakdown in results, and keep prior records separate. Free flight is unchanged.
- **11.018** Add a tested time-weighted flying bonus calculation; M4 integration and record separation remain pending.
- **11.017** Start gated runs in the air, aligned with the first gate; preserve Free flight runway starts and landings.
- **11.016** Derive generated gate heights from terrain while retaining the existing route geometry and clearance limits. Terrain-directed horizontal routing remains incomplete.

- **11.015** Document the mission gate-spacing specification and the unresolved route geometry tradeoff; implementation remains pending.

- **11.014** Remove landing references from gated results, course records, sorting, briefing and flight styles; correct the flight manual while preserving Free flight.

- **11.013** Remove landing quality from course ranks and retire the Landing Ace and Approach Ace badges.

- **11.012** Retire the Butter Landing contract and resolve fuel, speed and range contracts at the final gate. Runway alignment awaits a design decision.

- **11.011** Retheme five landing-oriented courses as gate runs, retaining their identities, seeds and weather.
- **11.010** d1: finish every gated run in the air at the last gate; remove return-to-base navigation and landing preview, and replace landing-related scoring with gate/time points while retaining medal thresholds.

- **11.009** Camera views open behind and a bit above the jet on every switch, and the middle view sits a little further back.
- **11.008** Third-person camera now follows Q and E roll rigidly like first person, removing the stabilizer lag and bank cap that caused the jerk.
- **11.007** Fix the third-person camera snapping when rolling with Q and E through inverted: the capped chase bank now holds its side instead of flipping in one frame.
- **11.006** Stop villages and cities flickering: keep a settlement visible through one-frame terrain coverage gaps during LOD swaps, and add hysteresis to the detail radius.
- **11.005** b36: enlarge normal and precision gates by 50%, including the ring, tube, pass flash and swept crossing radius.
- **11.004** b36: lengthen and brighten the dry flame, double nitro thrust, use 5 s drain and 20 s refill, and remove nitro speed and acceleration caps. Excess speed decays naturally after release; retain count-scaled gate top-ups.
- **11.003** Hide Perfect Line from player UI by default; keep testing access behind `?dev=perfect-line`.
- **11.002** Restore the featured cards to their pre-promotion layout and styling.
- **11.001** Restore the three featured missions and list Contour circuit, Weather approach and Perfect Line (prototype) under All courses.
- **11.000** Verify b32's approved Perfect Line prototype with 2,744 tests, production controls flights, 15 gate refills, immediate retry and unchanged local storage. The capture-free corridor run finishes airborne in 84.05 seconds, peaks at 100.0 ms per frame and 129.2 MB sampled heap, with no interval over 100 ms. Manual replay feel remains unverified; no scope expansion. See [b32 review](docs/reviews/perfect-line-b32/README.md).

- **10.999** Implement b32's approved Direction A feel test: one fixed canyon line, 15 existing gates, airborne start and finish, elapsed time and R retry. Keep scored missions, records, physics, budgets and paused exclusions intact.

- **10.998** Publish b31's docs-only exploration of three terrain-flying directions, honest prototype costs and open choices. Supersede the rejected 10.994 scope. No gameplay or engine changes; every feature and prototype still needs Daniel's approval. See [fun exploration](docs/gameplay/fun-exploration.md).
- **10.997** Finish variable-count picker previews, launch instructions and initial HUD copy. Use actual gate counts for known replay and Ops seeds, defer fresh-world time-target copy until launch, and keep Free flight unscored. This completes the approved b30 gate-count integration without changing live contract or scoring rules. See [b30 gate counts](docs/reviews/generator/gate-counts-b30.md).

- **10.996** Verify b30 with complete 15-gate and 100-gate production browser flights, all scaled refills, gold runway landings, native frame traces, sampled heap, all-catalog route/controls proofs and the full test suite. Keep the single approved gate-count change and paused exclusions intact. See [b30 gate counts](docs/reviews/generator/gate-counts-b30.md).

- **10.995** Implement the Oct 22 approved b30 gate-count change: seeded 15 to 100 gate corridors, a reusable 100-gate pool, scaled nitro awards, unchanged score and medal totals, and separate route records. Preserve terrain recipes, flight tuning and paused exclusions. See [b30 gate counts](docs/reviews/generator/gate-counts-b30.md).

- **10.994** Publish the docs-only roadmap step 4 gameplay overhaul scope, based on the current code, with progression, scoring, mission flow, hard limits, candidate phase costs, risks and A/B/C choices. Plan only, awaiting Daniel's choices; every overhaul phase and design choice needs separate approval from Daniel before any code is written. No implementation is approved. See [the gameplay overhaul scope](docs/gameplay/overhaul-scope.md).
- **10.993** Close the approved 72-mission polish pass with gate, spawn and theme proofs on seeds 42, 1337 and 9001, representative browser completions, sampled heap and a comparison against the retained 10.990 frame-spike evidence. Keep the five-theme inventory, physics, nitro, collision, water, budgets and paused exclusions intact. Any further theme or feature requires separate approval. See docs/reviews/generator/mission-polish-10.993.md.
- **10.992** Correct migrated-mission presentation using only the five existing themes: move River Run to inland Waterway, correct 39 stale descriptions and ten misleading names, and show the actual terrain recipe in route briefings and HUD labels. Preserve all 72 mission IDs, objectives, weather, scoring and flight tuning. This closes only Part B of the Oct 22 option B polish pass; any further theme or feature requires separate approval. See docs/reviews/generator/mission-polish-10.992.md.
- **10.991** Audit all 72 migrated generator missions on seeds 42, 1337 and 9001 with dense gate and spawn geometry checks, ordered trigger tests and headless controls flights. No broken gate or bad spawn is reproduced, so route generation is retained. This is only the Oct 22 option B polish approval; any further theme or feature requires separate approval. See docs/reviews/generator/mission-polish-10.991.md.
- **10.990** Verify the approved small migrated-mission frame-spike pass on matched Waterway Tour and Coastal Run seeds with capture-free completion flights, native frame intervals and sampled heap. Preserve all gameplay, visuals, physics, nitro, the 10.978 presentation fix and budgets. Timing is variable and a sustained spike-count reduction remains unproven. This closes only the Oct 21 option C pass; further themes and features need separate approval. See docs/reviews/generator/frame-spikes-10.990.md.
- **10.989** Reduce existing generated-mission frame spikes by copying unchanged seam cores directly and preparing retained terrain fade shader variants before launch. Preserve behavior, visuals, b20 physics, b21 nitro, the 10.978 presentation fix, collision, water and budgets. No new feature or theme is approved; further themes and features need separate approval. See docs/reviews/generator/frame-spikes-10.989.md.
- **10.988** Complete the approved Waterway migration proof and fix Waterway admission to the existing 12-family record-retention allowlist. All 72 existing fixed missions and all shared Ops periods now use the generator. The five themes are exactly Desert run, Mountain valley run, Coastal island run, Volcanic run and Waterway. Further themes and features need separate approval. Preserve paused systems, b20 physics, b21 nitro and all budgets. See docs/reviews/generator/proof-10.988.md.
- **10.987** Migrate monsoon-run, waterway-tour and all rotating Waterway tour periods to the approved Waterway generator theme. Preserve identity, weather, shared period seeds, objectives, scoring and medal logic with separate route and landscape records. All existing missions now use the generator. Exactly five themes are approved; further themes and features need separate approval. See docs/reviews/generator/legacy-migration-10.982.md.
- **10.986** Add the Oct 21 approved Waterway theme with inland rivers and a connected lake through the existing hydrology and water surfaces. Preserve the four earlier recipes, Random world, Free flight and existing migrations. Exactly five themes are approved; any further theme or feature requires separate approval. Migration follows in 10.987. See docs/reviews/generator/waterway-10.986.md.
- **10.985** Complete the approved existing-mission generator migration proof across 70 fixed identities and the three shared-period Ops entries. Keep monsoon-run, waterway-tour and unsupported rotating Waterway tour periods unchanged. Step 3 remains started; any further theme or feature needs separate approval. Verify 219 smoke cases, 33 completed-frame visual flights, thirteen migrated-mission gold landings and four original-theme gold landings. See docs/reviews/generator/proof-10.985.md.
- **10.984** Move 42 supported contract catalog missions onto the existing generator while retaining every objective, weather setting, scoring focus and replay identity. Preserve monsoon-run, waterway-tour and unsupported rotating Waterway tour periods on their original worlds. Fix migrated scoring restoration after a failed rebuild. Step 3 remains started; any further theme or feature needs separate approval. Verify 126 smoke flights and twelve gold landings. See docs/reviews/generator/legacy-migration-10.984.md.
- **10.983** Move the rotating Ops entries and 28 authored runs onto the existing generator recipes while retaining mission identity, contracts, weather, scoring and replay. Keep shared period seeds and separate migrated route and landscape records. Step 3 remains started; any further theme or feature needs separate approval. Verify 93 smoke flights and twelve gold landings. See docs/reviews/generator/legacy-migration-10.983.md.
- **10.982** Add a pure legacy mission generator adapter and the full catalog terrain mapping, retaining mission identity and separating route and landscape revisions. Catalog launches are unchanged in Part A. Step 3 remains started; any further theme or feature needs separate approval. See docs/reviews/generator/legacy-migration-10.982.md.
- **10.981** Verify twelve capture-free gold flights across all four polished generator themes on seeds 42, 1337 and 9001: every gate, nitro refill and runway landing passes. Maximum frame intervals are 50.1-83.4 ms with none over 100 ms; sampled heap peaks at 165.4 MB. Recheck older missions without polish. Step 3 remains started; further themes and features require separate approval. See docs/reviews/generator/proof-10.981.md.
- **10.980** Polish Coastal island run and Volcanic run with varied seeded courses, coastline detail, broken cone rims and gullies, stronger lava read, sea-air and ash lighting, and verified flat runway approaches. Coastal revisions 34/37 and Volcanic revisions 35/38 separate existing bounded records and ghosts. Further themes and features require separate approval. See docs/reviews/generator/polish-10.980.md.
- **10.979** Polish Desert run and Mountain valley run with seeded headings, mirrored and reshaped courses, varied gate heights, dune and mesa relief, mountain spurs, and warm desert or cool valley light. Verify flat runway approaches, earned gold and three tuning seeds per theme. Revisions 33/36 separate existing bounded records and ghosts. Further themes and features require separate approval. See docs/reviews/generator/polish-10.979.md.
- **10.978** Fix the early-flight compositor readback stall using the existing WebGL low-latency presentation path. Keep capture and camera changes out of timing acceptance. Preserve detail, distances, budgets, b20 physics and b21 nitro. Further themes and features require separate approval. See docs/reviews/generator/stutter-10.978.md.
- **10.977** Verify all four delivered approved themes with eight complete browser flights: each new theme on 1337, 2026 and 9001 plus seed-42 Desert run and Mountain valley run regressions. Check every gate, nitro refill, runway landing and medal; retain full-cadence frame, stutter, coverage, LOD and heap evidence. Step 3 remains started; further themes require separate approval. See docs/reviews/generator/expansion-completion-results.md.
- **10.976** Deliver the approved Volcanic run through the existing seeded generator, terrain and workers: giant cones, calderas, dark lava fields and ash-toned atmosphere. Reuse five gates, runway landings, medals and bounded theme records. Verify seeds 42, 73 and 808 in chase and cockpit. Four approved themes are delivered; step 3 remains started and further themes require separate approval. See docs/reviews/generator/expansion.md.
- **10.975** Deliver the approved Coastal island run through the existing generator, terrain workers, ocean, settlements, five gates, medals and bounded theme records. Verify seeds 42, 73 and 808 in chase and cockpit. Four themes are approved; Volcanic run follows in 10.976 and completion evidence in 10.977. Further themes need separate approval. See docs/reviews/generator/expansion.md.
- **10.974** Verify the approved generator and its initial two themes with six additional complete browser flights on seeds 1337, 2026 and 9001. Every flight clears five gates, refills nitro, lands and earns gold. Record full-cadence FPS, stutters, resident coverage, LOD and heap without changing budgets or flight tuning. Step 3 remains started; existing missions await their later overhaul. See docs/reviews/generator/completion-results.md.
- **10.973** Ship the approved Mountain valley run as the second approved theme: a seeded wide valley floor between mountains over six kilometres above it, with five gates and a generated runway landing. Share existing world generation, medals and bounded records. Preserve b20 physics, b21 nitro, existing missions and paused exclusions. See docs/reviews/generator/README.md.
- **10.972** Ship the approved Desert run: each launch generates a seeded desert world with dunes, mesas, badlands, dry washes, sparse towns and warm haze. Fly five low gates and land on the generated runway using existing medals and records. Preserve original missions, b20 physics, b21 nitro and all paused exclusions. See docs/reviews/generator/README.md.
- **10.971** Start approved step 3 with a pure seeded mission spec and terrain profile carried through existing terrain and settlement workers. The initial two theme recipes are reserved; Oct 20 approval now covers four themes including Coastal island run and Volcanic run. Preserve b20 physics, b21 nitro, existing missions and paused exclusions; theme delivery follows in 10.972 and 10.973.
- **10.970** Repair final b21 CI: fold nitro timings into the existing README controls list to preserve its length limit, and allow the unchanged three-seed hydrology regression 30 seconds on parallel workers. Preserve every assertion, production terrain and flight behavior. Step 2 remains done and step 3 remains pending approval.
- **10.969** Close approved roadmap step 2 after the verified b20 physics overhaul and b21 nitro and boost delivery. Mark missions as the next step pending explicit approval, preserve the current-mission polish freeze and all paused exclusions, and synchronize release metadata. See docs/reviews/nitro-b21/README.md.
- **10.968** Verify b21 in 78 production browser flights with 334 accepted stills: all 76 non-Free mission entries complete five gates with nitro refills and land, and Free flights on seeds 42 and 73 drain, refill, restart boost and stop on the runway. Retain source/hook hashes and excluded early-pilot attempts. Preserve gameplay and paused exclusions. See docs/reviews/nitro-b21/README.md.
- **10.967** Match the stronger nitro surge with a bass ignition rush, fuller sustained engine roar, smooth release and larger resolved afterburner plume. Reveal the exhaust with boost-only chase framing; retain clean first person and reduced-motion controls. See docs/reviews/nitro-b21/README.md.
- **10.966** Show nitro reserve and active boost beside the engine instruments, with a brief accepted-gate refill pulse and accessible meter values. Preserve the blue and pale-orange HUD palette and paused exclusions. See docs/reviews/nitro-b21/README.md.
- **10.965** Add the approved b21 nitro reserve, a stronger 650 m/s boost, gate refills and empty-edge hysteresis. Separate revision 32 records and ghosts while retaining older families. Preserve dry b20 physics and paused exclusions. See docs/reviews/nitro-b21/README.md.
- **10.964** Close the approved b20 physics half of roadmap step 2 after the lift/drag/stall and control-rate retune, revision 31 record isolation, compatibility fixes and 78 verified browser flights. Keep nitro and boost OPEN for b21, preserve all paused exclusions and leave the closed terrain and city/roads work unchanged. Synchronize release metadata. See docs/reviews/physics-b20/README.md.
- **10.963** Verify b20 in 78 production browser flights with 328 accepted stills: every one of the 76 non-Free mission entries completes five gates and lands, and Free flights on seeds 42 and 73 perform hard turns, stall/recovery, climbs/dives and full runway stops. Retain source/hook hashes, all excluded attempts and clean isolated audio repeats. Preserve missions, terrain, boost and paused exclusions. See docs/reviews/physics-b20/README.md.
- **10.962** Fix two b20 compatibility regressions found in production browser review. Derive the 80 kt takeoff brief from the configured rotation speed and keep revision 31 Free flight unscored and open after landing. Preserve all physics numbers, routes, records and boost behavior. Browser completion evidence continues in docs/reviews/physics-b20/README.md.
- **10.961** Retune jet lift, drag, stall progression and roll/pitch response for b20. Charge turn drag from the flight-path bend, preserve dry cruise and existing afterburner behavior, and recover low-speed stalls with power and forward stick. Store revision 31 records and ghosts separately, label retained pre-b20 records and exempt them from pruning. Pin numerical probes and historical terrain evidence to their proper runtimes. Browser flight verification follows. See docs/reviews/physics-b20/README.md.
- **10.960** Remove the ripgrep dependency from terrain close-out evidence validation. Enumerate source files with Git, preserving the frozen-runtime hashes and every evidence acceptance rule. Verify focused evidence checks, the full suite and the production build before the b20 physics retune.
- **10.959** Mark roadmap step 1 DONE for the scoped b19 terrain good-enough bar. Retain the six-seed appearance and normal-altitude LOD decisions, and three clean ten-minute flights on seeds 42, 73 and 1. Preserve the seed-1337 review-harness issue, excluded alternate-seed stalls and high-altitude image limitation in the final report. Synchronize release metadata without changing production physics or terrain. No b20 work starts. See docs/reviews/terrain-closeout-b19/final-report.md.
- **10.958** Record the third clean 650-second flight on seed 1 with the original review pilot and acceptance rules. Exclude the full seed-2026 and seed-9001 attempts for timing gaps, retaining all 66 stills. Validate all 21 required records and guard alternate-route, diagnostic, duration, coverage and timing acceptance. Keep production physics and terrain unchanged. See docs/reviews/terrain-closeout-b19/b19s-endurance.md.
- **10.957** Attribute the recurring seed-1337 stall to a synchronous cold hydrology query in the injected review pilot. Archive a short reproduction, a separate CPU/GPU trace and method timings. Keep the production runtime unchanged and terrain step 1 open pending the authorized alternate-seed endurance flight. Retain seed 1337 as a known review performance issue. See docs/reviews/terrain-closeout-b19/hitch-1337.md.
- **10.956** Publish the b19r terrain close-out report. The six-seed chase/cockpit appearance, five biome groups and normal-altitude LOD checks pass within the retained routes. Keep roadmap step 1 OPEN: only two of three required clean ten-minute flights pass, and both full seed-1337 retries contain unexplained timing gaps. Preserve production terrain, physics and all paused exclusions. See docs/reviews/terrain-closeout-b19/final-report.md.
- **10.955** Retain two full seed-1337 endurance attempts on the frozen 10.954 runtime. Both exceed 650 seconds without crashes, errors or coverage misses, but unexplained frame intervals exclude both from clean-flight acceptance. Archive all 44 stills and timing evidence. Keep terrain step 1 open for the third clean ten-minute flight. Preserve flight physics and all paused exclusions. See docs/reviews/terrain-closeout-b19/part-b.md.
- **10.954** Validate the fresh six-seed terrain repeat, normal-altitude LOD recordings and two clean 650-second endurance flights. Retain mission loading smoke checks and archive interrupted seed-1337 evidence outside acceptance. Keep terrain step 1 open until a fresh full seed-1337 flight passes. Preserve the production runtime, flight physics and paused exclusions. See docs/reviews/terrain-closeout-b19/part-a.md.
- **10.953** Audit terrain close-out b19 on six seeds in real-physics low-altitude chase and cockpit flights. Retain 36 stills, raw telemetry, source hashes and review-route corrections. No production terrain defect is reproduced. Keep roadmap step 1 open pending the fresh six-seed recheck, normal-altitude LOD review and three ten-minute flights. Preserve flight physics and all paused exclusions. See docs/reviews/terrain-closeout-b19/audit.md.
- **10.952** Ship the parked Weather approach mission as is, using seeded weather, five gates, existing approach guidance, medals, records and ghosts. Keep current main fixes and omit the bulky parked review artifacts. Verify focused and full tests, the production build and a browser flight; see docs/reviews/weather-approach-10.952/README.md. Preserve flight physics and paused exclusions.
- **10.951** Set the approved priority order to terrain, flight physics then nitro/boost, randomly generated terrain-shaped missions, and gameplay. Record the b18 through b21 plan, approval rule and current-mission polish freeze. Preserve paused exclusions, the approximate 200 MB heap target and closed city/roads redesign.
- **10.950** Repair CI by retaining the shipped accessible AGL description in instrument tests and trimming older README history to the changelog. Preserve neutral altitude readings, flight physics and all paused exclusions.
- **10.949** Polish existing flight reports so crash and ditch outcomes are clear and each failure reason appears once, while preserving score, coaching, retry and record behavior. Correct the featured-mission documentation to include the already-shipped Contour circuit. Add no features or mission types. See docs/reviews/debrief-10.949/README.md for focused tests and browser evidence.
- **10.948** Record six isolated, unprofiled 120-second city and northeast flights on the shipped 10.947 runtime. Pooled means are 39.01 and 38.33 FPS, p95 is 33.4 ms on both routes, and no flight interval exceeds 100 ms. Main-thread JS heap peaks range from 187.3 to 208.9 MB; one run exceeds the approximate 200 MB reference. Make no performance changes or improvement claim. See docs/reviews/performance-10.948/README.md for all runs and limits.
- **10.947** Fix focused debrief activation, restore controller retry and mission selection with release gating, and extinguish fuel-empty exhaust. Verify crash recovery, go-around, engine-out landing and keyboard/controller rollout without changing flight physics or collision. See docs/reviews/recovery-10.948/README.md for evidence and limits.
- **10.946** Polish cloud boundaries on existing meshes, correct port and starboard navigation lights, and label terrain-relative altitude AGL. Complete two ten-minute Free flights on seeds 31415 and 27182 with chase and cockpit stills every minute, plus matched before/after views. Preserve physics, collision, water, landscape revision 29, route revision 30, all resource budgets and paused exclusions. See docs/reviews/polish-10.946/README.md.
- **10.945** Bring the takeoff brief and Launch into the first viewport, explain lift-off speed and live first-gate controls, and return the debrief to mission selection with progress retained. Verify fresh-storage Training flights through keyboard events and the standard gamepad input mapping, with before/after stills. Preserve flight physics, collision, water, landscape revision 29, route revision 30, all resource budgets and paused exclusions. See docs/reviews/onboarding-10.945/README.md.
- **10.944** Add the featured Contour circuit, with seed-based terrain choices and two gates aligned to the generated runway approach. Complete all five gates and runway contact on seeds 42, 73 and 808, using existing medals, debriefs, ghosts and record families. Preserve existing routes, landscape revision 29, route revision 30, physics, collision, water, resource budgets and paused exclusions. See docs/reviews/contour-10.944/README.md.
- **10.943** Show earned mission medals, distinguish complete-circuit time records from gate splits, and give generated routes a length-based time-score allowance. Verify nine real-physics Training and Daily completions, bronze/silver/gold outcomes, faster retries, time goals and populated six-family record retention. Preserve landscape revision 29, route revision 30, physics, collision, water, budgets and paused exclusions. See docs/reviews/missions-10.943/README.md.
- **10.942** City/roads/infrastructure redesign CLOSED. All four criteria are DONE: (1) village coverage, 10.939, fifteen connected and one deliberate skip; (2) road integrity, 10.940, 92 roads and 22,245 segments; (3) long-flight stability, 10.941, three verified Free flights over ten minutes; (4) visual pass, 10.942, 42 inspected chase/cockpit stills across seeds 42, 73, 808 and 1337. No production repair is required; known minor issues and evidence are recorded in docs/reviews/infrastructure-10.942/README.md. Preserve landscape revision 29, route revision 30, physics, collision, water, all budgets and paused exclusions. Heap target remains about 200 MB.
- **10.941** Pass three long Free flights with the unchanged default review pilot: seed 73 reaches 650.6 seconds, seed 42 reaches 651.8 and seed 1337 reaches 653.4. Retain production weather, physics, collision and streaming, with zero recorded errors, unexplained crashes or terrain strikes. Inspect all 33 minute stills and verify frozen source hashes. Preserve landscape revision 29, route revision 30, water, all budgets and paused exclusions. See docs/reviews/stability-10.941/README.md for results and scope.
- **10.940** Pass the four-seed road integrity audit across 92 generated roads and 22,245 segments, with independent terrain, support, gap, attachment and planned street-end checks. Extend rendered far/near/far contact regressions to all four required seeds and inspect paired low-altitude chase/cockpit views. No production road defect is found; landscape revision 29, route revision 30, physics, collision, water, budgets and paused exclusions stay fixed. See docs/reviews/roads-10.940/README.md for audit numbers and limits.
- **10.939** Close surveyed village coverage at 16 of 16: fifteen connected and seed 73 at -3,8 deliberately skipped after one additional bounded attempt. Pin every site in generated coverage data and regression checks. Preserve all generation revisions, physical limits, resource budgets and paused exclusions. See docs/reviews/roads-10.939/README.md for evidence and the skip rationale.
- **10.938** Reproduce the seed-73 Free flight ridge strike at exactly 616.5 seconds, within 0.063 m of the original record. Capture the authoritative climbing impact and 26.249-degree slope, with resident/analytic ground agreeing within 7.5 mm. Preserve physics and collision; the existing eight-kilometre review pilot separately completes 653.7 seconds. Add generated contact/classification regressions and an isolated city-route FPS/stutter sample. Preserve landscape revision 29, route revision 30, water, all budgets and paused exclusions. See docs/reviews/ridge-10.938/README.md for evidence and limits.

- **10.937** Recover three of the four remaining surveyed coastal villages, bringing the corpus from twelve to fifteen connected sites. Use a bounded inland departure and preflighted local grade repairs, sharing the existing 5,000-probe allowance and enforcing four complete profiles. Preserve all twelve earlier connections, physical/span/clearance limits, neighbor/link caps, landscape revision 29, route revision 30, physics, water and paused exclusions. Seed 73 at -3,8 remains unresolved; Part C is partial. See docs/reviews/roads-10.937/README.md for tests, paired chase/cockpit stills and limits.

- **10.936** Keep mixed-LOD bank stitching attached to opaque fallback terrain until actual tile retirement, including new fine-neighbor publication on a held coarse owner. Wait for queued bank joins before fading in new terrain and serve those joins before admitting more tile results, retaining contact sampling, the deadline and upload cap. Extend wet-edge lighting and resident-bank checks across six 45 km low-altitude coastal passes with production chase/cockpit cameras. Preserve contact heights, independent water, landscape revision 29, route revision 30, all resource caps and paused exclusions. See docs/reviews/coastal-flight-10.936/README.md for measurements, evidence and limits.

- **10.935** Close coarse-LOD settlement foundation gaps by extending existing lower wall bodies into resident terrain. Keep roofs, placement plans and collision fixed; share the existing drape work allowance without adding draws or instances. Review matched low-altitude chase/cockpit views on three seeds and the historical seed-1337 coarse pose. Preserve route revision 30, landscape revision 29, physics, water, all resource caps and paused exclusions. See docs/reviews/foundations-10.935/README.md for evidence and limits.

- **10.934** Verify live Catalog and Ops behavior in the browser: a long-open UTC daily rollover, paused course selection, resume, same-mission retry, next-selection launch, historical Daily/Weekly/Monthly replay release and custom-seed release. Retain immutable active mission identity and exact protected record families. No production behavior change is needed in these exercised paths. See docs/reviews/catalog-10.934/README.md for browser states, screenshots, focused checks and remaining limits. Preserve route revision 30, physics, all budgets and paused exclusions.

- **10.933** Fix first-gate inflation by ramping departure clearance to the full 120 m gate corridor over at most 800 m, with the same fixed probes and a small departure reserve. Verify Training Orbit from launch through takeoff, five real-physics gate crossings, return, final approach and landing without opening settings. Keep gate-to-gate clearance, flight physics, water, collision and budgets unchanged. Route revision 30 skips incompatible ghosts while preserving saved records. See docs/reviews/training-10.933/README.md for controls-only evidence and manual-handling limits. Paused systems remain excluded.

- **10.932** Extend the common 17.5 m color and normal derivative to shoreline, lake and river-bank boundaries. Retain the 10.929 exposed-bank connectors and preserve contact heights, water surfaces, collision, landscape revision 29 and all budgets. Measure identical tile pairs and review four seeds in low-altitude chase/cockpit views. See docs/reviews/wet-edges-10.932/README.md for measurements, city-route FPS/stutter and verification limits. The active heap budget remains about 200 MB; no memory optimization is attempted. Paused systems remain excluded.

- **10.931** Set the heap diagnostic default to about 200 MB, support northeast and city routes, and keep allocation sampling opt-in. Capture one snapshot per route: northeast reaches the 200 MB trigger at 14.15 seconds; the city run peaks at 148.2 MB and falls back to a route-end snapshot. Post-collection main heaps are 76.8 and 74.4 MB; strong snapshot self totals are 87.28 and 87.30 MB. Native backing storage is the largest self category. No retained-memory optimization is justified below the revised target. The actual city peak snapshot and absolute northeast route peak remain unverified. See docs/reviews/memory-10.931/README.md for raw snapshots, rankings and limits. Preserve all budgets and paused exclusions.

- **10.930** Review three controls-only real-physics Free flights longer than ten minutes on seeds 73, 1337 and 2026, retaining 33 minute stills and the shorter failed pilots. Fix floating settlements before terrain coverage, block-like stars, bright night clouds, narrow fair-weather cloud columns and oversized cruise exhaust. Preserve flight physics, collision, landscape revision 29, all resource budgets and paused exclusions. The 199 affected checks, star pixel regression and paired production-pose review pass. Seed 73 crashes after 616.5 seconds; the city and coast retries finish beyond 620 seconds. Coarse-LOD foundation gaps, universal road/coast acceptance and manual handling remain open. See docs/reviews/flights-10.930/README.md for evidence, reproduction and limits.

- **10.929** Extend terrain/biome polish with shoreline bank stitching at resident mixed-LOD edges. Clip exposed connectors to the higher water surface instead of dropping intervals with one submerged edge or within the old two metre exclusion band. Keep submerged beds open, split crossing water grades, and preserve core terrain/contact/water buffers, landscape revision 29 and all draw/publication budgets. All 120 independent probes across 24 measured gaps pass, versus zero before, with byte-identical core hashes. Added seam geometry is recorded without a performance claim. See docs/reviews/shores-10.929/README.md for paired low-altitude coast views and limits. Broader shoreline coverage and continuous-flight polish remain open; paused systems stay excluded.

- **10.928** Verify the inclusive 30 degree nose/track glide filter in Free flight, Training Orbit and Thermal Run, with generated-world HUD probes, paired landing stills and accepted touchdown. Add combined crab/drift boundary coverage at multiple speeds. Correct the review assertion for missions frozen at accepted landing contact. Existing 10.925 regression and landing evidence were already committed. All 66 focused checks pass. Preserve flight physics, collision, landscape revision 29, budgets and paused exclusions. See docs/reviews/landing-10.928/README.md for evidence and limits. The active heap target is now about 200 MB; historical 155.4 MB comparisons remain historical.

- **10.927** Connect the inspected seed-42 and seed-808 coastal villages by keeping low settlements on the coastal detour path even when their dry street joins are uphill, and concentrating the existing eleven search lanes near the centre. The fixed four-seed/eight-village survey improves from five to seven connected sites; a sixteen-village expansion improves from ten to twelve with no connected-site regression. Four expanded-survey sites remain rejected under unchanged span, height, grade and clearance limits. Preserve the 5,000-probe allowance, four complete profiles per link and four neighbor attempts, dry joins, supported crossings and all stream/render budgets. Landscape revision 29 preserves saved progress while skipping incompatible ghosts. See docs/reviews/roads-10.927/README.md for expanded survey, paired low-altitude views and limitations. Northeast heap, the historical 400 ms cause, manual handling and broader network acceptance remain open; paused systems stay excluded.

- **10.926** Remove measured mixed-LOD seam allocation churn without changing rendered buffers. Sampled diagnostic allocation falls from 14.414 to 1.516 GB; all 35 tile-pair attribute/index and restored-skirt hashes match 10.925. Fresh matched six-flight sets reduce intervals over 50 ms from 496 to 313, while pooled p95 and the 83.4 ms maximum stay unchanged. Northeast peak heap falls from 201.6 to 190.8 MB and still misses 155.4 MB; city peak is 222.7 versus 223.2 MB. The historical 400 ms gap is not reproduced and its cause remains unverified. Preserve contact/water, detail, all budgets, revision 28 and paused exclusions. The 123 focused checks, production build and paired low-altitude chase/cockpit review pass. See docs/reviews/performance-10.926/README.md for raw evidence and limits; memory and overall performance acceptance remain open.

- **10.925** Show Free flight final glide guidance and give its valid approach cone navigation priority. Include the exact 30 degree nose and ground-track boundary despite floating-point rotation error, while rejecting measurable excess. Review three generated runways in Free flight and Training Orbit through real physics contact and desktop debrief, with paired low-altitude production chase/cockpit views. Preserve flight physics, collision, terrain, water, budgets, revision 28 and paused exclusions. Scripted approaches prescribe the trajectory and pre-complete Training gates; manual handling and full gate flights remain unverified. See docs/reviews/landing-10.925/README.md for evidence and limits. Northeast memory/hitch acceptance and broader coastal coverage remain open.

- **10.924** Match dry shared-edge lighting normals on the 17.5 m world basis and join resident mixed-LOD edge profiles with render-only connector skirts, including non-nested grids. Preserve contact heights, core terrain positions and indices, water, distances, all configured budgets, revision 28 and paused exclusions. Edge publication shares the existing upload deadline and cap, with no additional draw. Final evidence matches 35 identical before/after tile pairs with zero tested uncovered dry gaps. See docs/reviews/terrain-10.924/README.md for measured edge deltas, geometry cost, paired four-seed views and limitations. Landing follow-through and northeast memory/hitch acceptance remain open.

- **10.923** Use a common 17.5 m slope-tint basis at dry tile boundaries to remove mixed-LOD rock-color seams. Four actual shared-vertex jumps of 0.019-0.114 RGB fall to zero while heights, normals, indices, water and collision stay byte-identical. Review alpine, badlands, green and volcanic terrain plus roads and sea contact on four additional seeds. Preserve detail, distances, all budgets, revision 28 and paused exclusions. Additional boundary probes add measured CPU cost; the 155.4 MB northeast heap target, large hitches, remaining geometric/normal seams and actual landing approaches remain open. The 96 focused checks, production build and 32 paired low-altitude chase/cockpit views pass. See docs/reviews/terrain-10.923/README.md for measured CPU cost and remaining geometry/normal seams.

- **10.922** Retain verified road fitter/refit, biome blend and shader/material allocation improvements. Cached 1,200-color CPU falls from 1.911 to 1.101 ms and rough road fitting from 62.759 to 12.967 ms, with identical payloads. Drop shared fallback materials, quad merging and unproven scheduler/sort experiments. Final matched six-flight results reduce >50 ms intervals from 92 to 38, but retain a 400 ms hitch and northeast peak heap of 214.7 MB against the 155.4 MB target; memory and overall performance acceptance remain open. City peak heap falls from 204.1 to 184.4 MB. Preserve detail, distances, all budgets, revision 28 and paused exclusions. See the performance review for evidence and limits.

- **10.921** Retain planar regional road triangles only after checking the enclosing near, mid, far and horizon terrain lattices. The flat 24 km asphalt fixture returns from 16,207 to 3,027 vertices and retains its original index/refit assertions. Replace the obsolete shoulder row-count assertion with direct triangle coverage checks: raised gravel lips and outer soil edges stay outside the asphalt lane. Hidden near/coarse bends still tessellate, and real far-near-far road contact remains verified. Preserve all distances, budgets, engineered anchors, revision 28 and paused exclusions. See [the road CI review](docs/reviews/roads-10.921/README.md) for evidence and limits.

- **10.920** Start terrain/biome polish by blending material detail with the existing palette weights instead of switching ash, frost, geology, riparian and alpine effects at the dominant biome boundary. Reuse fixed material/color scratch. Seven measured boundary jumps fall from 0.058-0.213 to at most 0.00000124 RGB; fourteen pure-biome palettes and six independent non-color terrain/water payloads remain unchanged. Eight low-altitude chase/cockpit views pass. The 118 focused terrain checks, production build and metadata checks pass. This adds CPU color work: the cached 1,200-color median rises from 0.745 to 2.323 ms, with unchanged geometry and payload sizes. Keep timings, rejected HMR pilot and limits in [the terrain review](docs/reviews/terrain-10.920/README.md). Preserve physics, collision, water detail, distances, every budget, revision 28, records and paused exclusions. Broader terrain/coastal coverage, excavated road cuts and current-revision matched performance/heap acceptance remain open.

- **10.919** Connect the inspected seed-73 coastal village with a bounded two-way inland detour, using the existing refinement allowance and retaining dry joins, building clearance and bridge/grade/support limits. Fit regional asphalt, shoulder and paint faces to the terrain triangle lattice, with raised gravel lips and closed soil edges. Actual far-near-far interior probes remove sampled buried and floating road faces; low-altitude chase/cockpit views inspect the coastal connector and steep seed-1 route. Tessellation adds road geometry without reducing any detail, distance or budget, and does not establish a performance or heap win. Preserve fixed bridge/fill buffers, collision and paused exclusions. Landscape revision 28 preserves records while skipping incompatible ghosts. The 158 focused checks, production build and browser review pass. Keep the evidence, geometry cost and coverage limits in [the road review](docs/reviews/roads-10.919/README.md). Broader coastal coverage, current-revision continuous performance and terrain/biome polish remain open; terrain excavation is not added.

- **10.918** Finish local weather audio with cell-following steady wind at full airspeed and a fixed storm rumble bed sharing the engine noise buffer. Fade rain/snow audio at their visible source layer and convective rumble/buffet above the cloud top; keep fog through the deck. Preserve profiles, locks, transport and flight physics. Seven production-loop low/high flights cover clear, cloudy, overcast, fog, rain, storm, snow and blizzard conditions with stable weather pools and no page/shader errors. A 900-second, 612 km repeated corridor has matched post-warmup lower-decile heap of 78.5 to 77.7 MB, a 195.9 MB peak and stable resources. Short-flight peaks reach 239.2 MB, so overall heap acceptance remains open. Keep every run, still and limitation in [the weather review](docs/reviews/weather-10.918/README.md). The 77 focused checks, production build and chase/cockpit visual review pass. Preserve geometry, collision, water detail, distances, every resource budget, ghost revision 27 and paused exclusions. Coastal connectivity and rough-terrain road artwork are next; subjective audio balance, manual handling and always-new-region memory remain unverified.

- **10.917** Reduce streaming and city allocation churn with height-only drape staging, reused scheduling scratch, streamed road rows and independent bridge material state. Prepare silent audio during boot while retaining both shadow warmups and cooperative preparation. Three matched flights per route reduce >50 ms intervals from 88 to 49, >100 ms intervals from 5 to 0 and the worst interval from 499.9 to 66.7 ms. City peak heap falls from 195.0 to 149.7 MB, but northeast peak rises from 149.6 to 217.8 MB and fails the 155.4 MB target. Attribute captured startup gaps to compositor canvas readback/GPU waits; the exact 483/500 ms flight-gap cause remains unproven. Keep all runs and limitations in [the review](docs/reviews/performance-10.917/README.md). The 192 focused checks, production build and low-altitude chase/cockpit visual checks pass. Preserve every geometry, collision, water, distance and resource budget, ghost revision 27 and paused exclusions. Heap acceptance, broader weather/audio, coastal connectivity and rough-terrain road artwork remain open.

- **10.916** Carry regional fronts, world-cell cloud identities, interpolated cloud drift and the distant sky with one deterministic seeded prevailing wind. Keep local wind strength and gusts tied to the existing weather fields, with smooth directional variation. Preserve manual profiles/locks, pause, revisits, all cloud/rain/snow capacities, draws and workers. Re-center the developer storm path for the new transport. All 70 focused weather checks pass; inspect six production-camera chase/first-person stills crossing clear/cloudy/rain at 150 m AGL, with matching wind, fog and buffet telemetry and no page/shader errors. See [the weather review](docs/reviews/weather-10.916/README.md). The [10.915 instrumented comparison](docs/reviews/performance-10.915/README.md) still has more >50 ms hitches and higher heap peaks, with one unproven 483 ms native/scheduling gap; it excludes this weather follow-up. No overall FPS/heap win is claimed. Broader weather/audio and sustained-memory acceptance, coastal connectivity and rough-terrain road artwork remain open. Geometry, collision, distance, ghost revision 27, records and paused exclusions remain unchanged.

- **10.915** Attribute cold shader, hydrology and GC stalls; construct requested worlds directly, stage streamed geometry and exact-catchment survey work, and warm both shadow-light counts before launch. Preserve geometry, collision, detail, distance and every existing budget. Three instrumented before/after flights per route reduce >100 ms intervals from 7 to 1, but >50 ms intervals rise from 51 to 71, p95 stays 33.4 ms, and the worst interval rises from 250.0 to 483.3 ms. City/northeast peak heaps rise from 184.9/155.4 to 194.2/199.3 MB. No overall FPS or heap win is claimed. Retain every final run and diagnostic pilot in [the hitch review](docs/reviews/performance-10.915/README.md). The remaining native/scheduling interval, startup gaps, sustained memory, workerless throughput, coastal connectivity and rough-terrain road artwork stay open. Keep the 10.914 matrix/drape changes, ghost revision 27, records and paused exclusions.

- **10.914** Lock development reviews to pixel ratio 1 at 1280 x 720 and save three before/after flights each for the seed-1337 city and seed-73 northeast routes. Profile fast travel and the loaded city core. Remove forced static-scene matrix updates and unchanged Float32 drape publications while preserving atomic contact updates, dynamic transforms, geometry, collision, water detail and every existing budget. The twelve matched flights show no FPS or heap win: p95 stays 33.4 ms, >50 ms hitches rise from 48 to 62, and city peak heap rises from 176.1 to 201.4 MB. Keep the raw results and CPU evidence under [the performance review](docs/reviews/performance-10.914/README.md). All 114 focused checks and the production build pass; city-core and low-altitude chase/first-person stills are inspected. Ghost revision 27 and saved records remain. Cold initialization, indivisible attachment spikes, workerless throughput, sustained memory acceptance, coastal connectivity, rough terrain road artwork and broader contact acceptance remain open. Paused systems stay excluded.

- **10.913** Draw local and regional gravel shoulders as two outer bands instead of a full cap across the asphalt. Keep four triangles per profile segment and the same draws, worker/profile/support caps and 1,024-vertex drape budget; shoulder rows use four vertices instead of three. Inspect shoulder height beside the lane. Extend actual far-near-far asphalt and shoulder checks to a seed-1 ground grade above 20% and a seed-73 coastal site near 5 m elevation. Add a fixed coastal review destination. Ghost revision 27 and saved records remain. Full triangle-interior/live-transition contact, globally connected coasts and controlled performance/memory acceptance remain open.

- **10.912** Refine settlement places with a compact paved village core, residential frontage and a distinct industrial edge. Add farmhouse, rowhouse, inn and depot footprints using existing instance families. Survey up to four gentle dry sites per farm, keep fields only with both accepted farm buildings, and retain rural access lanes independently of cultivation. Prefer outward fuel-stop arterials for regional attachment within the same eight-candidate dry-shoulder check. Reject incomplete fuel pads. Add on-demand low-altitude views of actually loaded neighbourhoods. Keep four settlements, 1,500 buildings, six regional links and all worker/profile/support/draw budgets. Planning stays in the existing worker; ghost revision 27 skips incompatible paths while preserving saved records. Rough/coastal artwork, continuous gameplay travel and controlled performance/memory acceptance remain open.

- **10.911** Keep final glide guidance within 30 degrees of inbound nose and ground track, allowing modest crosswind crabs. Keep Training Orbit hints visible through gates, return and repeated approach setup until completion or a crash; ordinary missions retain timed hints. The pushed 10.910 thermal selection and CI repairs take precedence over the saved duplicate edits. Ghost revision 26 and saved records remain. Focused checks and rendered review fixtures cover the change; complete generated-world approaches and physical-device onboarding remain open.

- **10.910** Repair CI snapshots against clean 10.891 before the road overhaul, retaining byte-level synchronous/cooperative, interleave and cancellation checks. Read extracted settings CSS, update manual assertions and README history, isolate admission tests from real route searches and allow the full five-seed water scan its own CPU timeout. Fix the real seed-27 thermal anchor selection within the same nine-pocket bound without changing lift physics. Cities favor a second buildable spoke at least 60 degrees from the first, within the existing four attempts and one village/two city success limits. Pin the real seed-32 replacement of a usable near-parallel road. Add loaded-road chase/first-person trace controls and seed-73/seed-1337 far-near-far vertex checks. Ghost revision 26 preserves saved records. Keep four settlements, 1,500 buildings, six regional links and all worker/profile/support caps. Rough/coastal artwork, actual low-altitude visual review and controlled performance/memory acceptance remain open; no browser is connected for saved review stills.

- **10.909** Extend the development-only flight recorder with repeatable city corridors and bounded settlement/building/road resource timelines, keeping the original route unchanged. Test fixed endpoints, opt-in terrain following, camera labels, missing telemetry, resource caps and peak counts. Save complete historical/current 81.6 km runs with identical instrumentation, explicitly rejecting a controlled comparison because adaptive pixel-ratio ranges differ. Low-altitude and sustained-memory acceptance remain open; pause after this checkpoint at the user's request. Production gameplay, generation revision 25, records, budgets and paused exclusions are unchanged.

- **10.908** Try up to four ranked regional neighbours until a village has one buildable link or a city has two. Preserve terrain/clearance/structure rejection rather than abandon all connectivity after a failed preferred road. Share deterministic worker/fallback selection and keep compact graph messages; reuse profiles with an eight-entry/8,192-point worker-only cache, including failure/context guards. Add a real seed-73 three-failures/fourth-success regression and review destination, plus candidate/order/budget/cache/worker checks. Ghost revision 25 preserves records. Rendering and route/support limits remain unchanged; broader network and controlled gameplay/performance acceptance stay open. No terrain/water, weather, flight or paused-system changes.

- **10.907** Keep regional roads and shoulders clear of rotated buildings and fuel-station canopies. Resolve full corridor and protected blueprints within the worker, preserving compact messages and loaded-root independence. Add a temporary spatial index and bounded cell discovery; apply clearance to corridor edges, rounded/refined routes and broad fallbacks. Reject obstructed joins without removing buildings. Add cut/reroute, intermediate/relocated protected, footprint, order, worker ownership and generated-route regressions. Ghost revision 24 preserves saved records. Rendering/profile/support caps and all paused exclusions remain unchanged; broader network and controlled gameplay/performance acceptance stay open.

- **10.906** Move expensive regional neighbour discovery into the existing settlement worker. Fairly dispatch roots, graphs and profiles through one slot; retain protected fallback descriptors and send compact ground attachment endpoints instead of complete neighbouring cities. Add callback/priming, payload, fairness, stale/departed-source, malformed/recovery and protected-worker regressions; prove full/compact generated roads match. Keep generation revision 23, records, graph density and all rendering/profile/support limits. Controlled gameplay performance and wider network/clearance review remain open. No terrain/water, weather, physics or paused-system changes.

- **10.905** Route regional roads through bounded terrain corridors rather than only broad seeded arcs. Add local slope/water/relief/turn costs, exact-endpoint corner rounding, bounded bad-section refinement and complete-profile grade checks. Engineer short dry gullies with real bounded fills/piers; retain level water decks, exact street joins, existing height/support limits and collision integration. Keep all settlement/road rendering limits. Add synthetic and generated-route, probe, structure, collision and rejection regressions plus loaded-viaduct inspection. Ghost revision 23 preserves records. Increased worker planning is not an FPS claim; broader network/travel/performance acceptance remains open. No terrain/water, weather, flight or paused-system changes.

- **10.904** Resolve protected settlement blueprints before road discovery so fallback landmarks, neighbour links and late worker replies agree on the actual site. Retain at most two selected plans independently of rendered roots and clear them on reset/disposal; reuse them for synchronous retries. Add fallback link/reply and order/admission-independence checks. Keep the 24-neighbour ring and all graphics/profile/support limits. Ghost revision 22 preserves records while rejecting incompatible road playback. Wider network/travel/performance acceptance remains active; no terrain/water, weather, flight or paused-system changes.

- **10.903** Fix settlement admission starvation and partial failed evictions with a nonmutating resident-budget preview. Keep blocked ready cities for later while loading admissible villages, and rank only eligible eviction victims. Release regional bridge-support instance buffers on unload while preserving shared geometry/material ownership and collision/draper cleanup. Add four reproducing regressions. Keep all settlement/building/road/profile/support budgets and ghost revision 21; world blueprints, terrain/water, weather, flight and paused exclusions are unchanged. Full city/network and sustained travel/performance acceptance remain active.

- **10.902** Join regional links to real dry ground streets rather than bridges, ramps or invented centre points. Check full road/shoulder clearance at at most eight ranked attachment candidates per endpoint; return no road when no valid attachment exists. Canonicalize direct generation so opposite discoveries produce identical crossings. Reserve elevated local-road and shoulder footprints against buildings while retaining ground-only frontage. Add reproducing connection/order/viaduct-clearance and bounded-probe checks plus a read-only loaded junction review. Ghost revision 21 preserves records. Keep graph rarity, four settlements/1,500 buildings/six links, profile/support budgets, terrain/water, weather, flight and paused exclusions unchanged. Broader city/network and continuous-flight/performance/memory review remain active. Close angled joins with terrain-checked aprons in existing meshes and retain sampled centres in wide ground-road sections; shared indexed road vertices prevent split refits and reduce steady vertex/probe counts without added draw calls. Controlled performance validation remains open.

- **10.901** Correct the city layout exposed by actual rendering: cluster central districts into a larger urban core, connect outer neighbourhoods through a bounded parent/loop network, and replace the many-way central highway junction with a small civic ring. Preserve broad city extent, physical building sizes, district uses, parks and rural places. Reduce outer street branches to stay below the existing proposal bound. Replace oversized floating anchor cones with modest, collidable blue/orange rooftop antennas. Hint dynamic surface buffers and check payload lengths before traversal. Add central-density/no-origin-convergence and rooftop-placement regressions and advance ghost compatibility to revision 20 without deleting records. Streaming/structure budgets, terrain/water, weather, physics and paused exclusions remain unchanged. Complete continuous-flight/performance/memory acceptance remains open.

- **10.900** Refit marked road/ground surfaces to actual streamed terrain after mesh changes with bounded, atomic updates; leave engineered bridge decks/fills elevated. Ground local street shoulders independently and give local water crossings the same deck/support system as regional links. Index bridge decks, piers and soil approaches for point and high-speed swept collision while keeping space below decks open. Share support placement, embed footings, preserve bridge marking heights and reject fragmented/wet ground patches. Add a read-only loaded-bridge inspection pose. Keep four settlements/1,500 buildings/six links and fixed profile/support budgets; ghost revision 19 preserves records. Controlled travel/memory and complete river-bridge artwork acceptance remain open under the slow review browser. No water/terrain generation, weather, flight or paused-system changes.

- **10.899** Replace disk-scattered settlements with compact road-frontage villages and mixed-use city districts. Add physical house, apartment, office, shop, warehouse, workshop, civic, barn and country gas-station types; batch canopies, pumps, columns and barn silos. Reserve parks, plazas, agricultural plots and forecourts and drape their independent geometry over sampled relief instead of floating flat greens. Validate service pads and canopy/column collision, bound ground/road payloads and retain existing streaming limits. Advance ghost compatibility to revision 18 without deleting records. Bridge collision, actual-LOD road contact and sustained performance/visual acceptance remain open; no paused-system, water/terrain generation, flight or weather changes.

- **10.898** Start the approved road/settlement overhaul: smaller physical buildings, narrower roads, independently grounded regional cross-sections/shoulders, explicit river decks and supported approaches, soil fills, deck sides/rails and continuous marking phase. Bound profile/support counts and validate worker metadata. Advance ghost compatibility to revision 17 without deleting records. Save a seed-73 village checkpoint; sparse layouts/flat greens, districts, parks, farms, gas stations, building types and full bridge/LOD/collision/performance acceptance remain required. Preserve streaming limits, terrain/water, physics, weather and paused exclusions.

- **10.897** Prevent fair-weather cumulus billows flattening into wide discs when fitting shallow envelopes; keep interior-density bounds aligned and deep-storm treatment unchanged. Add a reproducing shape regression and actual fair-weather cloud entry/exit coverage. Inspect a corrected exterior and retain a completed historical baseline with its 1.15-second hitch; reject the next throttled run. Full visual/continuous-flight/audio/performance/memory acceptance remains open. Fixed weather pools, terrain distance, physics, records and paused exclusions remain unchanged.

- **10.896** Use actual chase/cockpit cameras in developer weather inspection and travel, correct aircraft +Z orientation, retain continuous-travel camera interpolation and report actual mode/FOV. Downgrade previous custom-camera screenshots to tuning-only evidence. Production flight cameras/physics, weather pools, terrain distance, records and paused systems stay unchanged. Full weather acceptance remains open under the slow review browser.

- **10.895** Tune cloud cores/towers, bound storm-billow stretching and match cloud-interior sky scattering/output colour to geometry fog. Improve fine snow within the existing cap; cache manual climate envelopes at 5 Hz and remove cloud advisory banners. Add whole-formation review, checked regional transition paths and a bounded 900-second recorder. Verify actual-cloud entry/exit, true pause, resource identities, presets and authored locks. Save partial visuals and one completed 81.6 km historical baseline, including its 1.75-second hitch; reject later throttled/mismatched attempts. Full family, continuous-flight, gameplay/audio and three-run performance/real-time memory acceptance remain open. No terrain, water, physics, mission, distance or paused-system changes.

- **10.894** Add one pooled, depth-tested distant-rain batch capped at 16 shafts, synchronized with visible wet banks. Vary seeded rain lengths/opacity and snow sizes/opacity, with near-camera fading and no particle-count increase. Replace global lightning brightness with localized cloud illumination and one simulation-timed, distance-delayed/attenuated thunder event. Preserve pause, reseed, reduced-motion, preset and audio preferences; cancel stale preset-switch flashes. Correct the retained 30 Hz cloud matrix cadence to the intended 5 Hz. Add event/pool/cadence/audio regressions and storm review controls. Inspect storm/rain stills; full visual, continuous travel, gameplay/audio and performance/memory acceptance remain open under the observed slow browser. Preserve terrain, water, physics, records, mission IDs, distance and paused exclusions.

- **10.893** Begin the approved regional-weather/cloud batch. Separate coverage, moisture and convection; add shared cloud/source heights and visibility. Replace travel-dependent cloud recycling with seeded world cells and deterministic crown/sheet/wisp layouts, preserving fixed budgets. Sample at 5 Hz and interpolate weather, drift and opacity. Add reproducible review controls and cloud inspection views; test distribution, revisits, pool bounds, paused drift and existing weather compatibility. Preserve terrain, water, physics and saved data. Precipitation/storm delivery and final visual/performance acceptance remain open; the unchanged browser baseline is throttled near one frame per second, not evidence of a performance win. Paused systems and deferred EST/per-level work remain excluded.

- **10.892** Archive the current revision-16 water build's matching 81.6 km full-game run and baseline comparison. Preserve real frame-time hitches, startup/heap regressions and measurement limitations rather than claiming a speedup. Remove temporary diagnostic instrumentation; no generator, flight, weather or streaming-budget change ships. Finish this water delivery batch and leave weather as the next requested phase, with incomplete continuous field checks explicitly retained. Keep saved records, paused exclusions, deferred EST wiring and per-level generation unchanged.

- **10.891** Correct coarse wetland-bank terrain poking through continuous water, using bounded build-time shoreline probes and matching shared-edge/normal halos. Protect runway cores and keep near detail, water payload, render distance and streaming limits unchanged. Add a water-only sampler, actual ground/water LOD regression, seam, dry/deep-bed, airfield and sampler-agreement checks. Inspect the fixed wetland overview and aircraft-scale view; record the remaining 1-5 ms affected far-build overhead. Advance landscape revision to 16 without deleting saved records. Final current-revision gameplay-performance and water/weather travel review remain open. Preserve half-strength delayed assist, regional weather and paused exclusions. Actual EST wiring and per-level generation remain deferred.

- **10.890** Retain more actual wetland depressions as neighbouring ponds, preserving dry-province lake probability, minimum pond size and sparse overall water coverage. Replace small-basin two/three-lobe harmonics with spatial shore noise. Keep at least one fully level generated span at narrow confluences so sub-section plateaus do not disappear during sampling. Strengthen coastal access to nine of ten starts and add wetland-cluster and actual narrow-junction regressions. Add a fixed wetland-chain review; record higher CPU/payload costs and remaining appearance/performance checks. Advance ghost landscape revision to 15 without deleting records. Preserve long main stems, slower taper, half-strength delayed assist, regional weather, render distance, streaming budgets and paused exclusions. Actual EST reset wiring and per-level generation remain deferred.

- **10.889** Fix regional river-to-sea mouth optics without changing physical surfaces. Zero-level ribbons sample the shared coast field for sea depth, palette and current blending even when the tile has no analytic basin. Verify the previously failing seed-73 cap in first person and chase, and add an actual-generated endpoint regression. No extra geometry, attributes, persistent cache or frame-time work; affected builds add coast samples. Preserve longer main stems, slower taper, generation revision 14, delayed half-strength assist, regional weather, render distance, streaming budgets and paused exclusions. Broader low-altitude field review remains open; actual EST wiring and per-level generation remain deferred.

- **10.888** Keep development-only full-game review windowed and force chase during launch/reset without changing saved camera preferences. Record actual camera identity and test the reported result. Complete matching 81.6 km maximum-speed baseline/current runs: frame median/p95 are 17.5/24.0 ms before and 17.4/24.1 ms after, with higher startup and peak heap costs and long hitches retained. Preserve raw evidence and comparison limitations; no broad speedup claim. Low-altitude review reveals a remaining curved river-mouth color boundary, so complete water artwork and final field review remain open. Generation revision 14, flight handling/assist, regional weather, render distance, budgets and paused exclusions are unchanged. Actual EST wiring and per-level generation remain deferred.

- **10.887** Measure actual callback cadence during long hitches instead of displaying synthetic 60 Hz; preserve fixed-step hitch protection. Add an opt-in development-only fixed-route full-game recorder with bounded frame samples, explicit pause/hidden exclusion, startup coverage, optional heap and GPU resources. Add an actual-cloud interior review probe and inspect storm/interior stills. Reject the host-throttled historical run as performance evidence; controlled full-game comparison remains open. Preserve water generation revision 14, flight handling/assist, regional weather, render distance, streaming budgets and paused exclusions. Actual EST reset wiring and per-level generation remain deferred.

- **10.886** Join both wide outlet banks to their source lake with one bounded, submerged cross-section and existing shore clipping. Fit that row inside narrow coves to avoid rectangular water behind the lake. Preserve shared carving/rendering/collision geometry, routes, long main stems, slower taper, render distance and streaming limits. Add focused dry-wedge, broad-cove and unrelated-span regressions; inspect the seed-42 pond view. Cached geometry grows slightly in two measured regions and CPU timings vary; no gameplay-performance claim. Ghost revision 14 preserves records. Controlled full-game startup/travel/memory comparison and final Free flight/weather review remain open; actual EST wiring and per-level generation remain deferred.

- **10.885** Refine lake/pond shores into one shared 128-point polygon without extra terrain probes or radial overshoot. Keep original cove/extent anchors, and protect both higher and lower independent river junctions from lake-bank blending. Fix the seed-42 uphill reconnection exposed by refinement; pin actual wet centreline grades and migrate deterministic contour snapshots. Preserve 4.112x mean main-stem length, the 8 km taper, sparse water, render distance, cache ownership and streaming budgets. Each basin adds 256 cached contour bytes; water-heavy tile payload grows, so this is not a performance win. Inspect pond and lake-outlet stills. Ghost revision 13 rejects incompatible playback without deleting records. Broad mouth corners and controlled full-game performance review remain open; actual EST wiring and per-level generation stay deferred.

- **10.884** Follow shared river endpoint directions with curved physical centrelines, not only rotated bank normals. Retain existing sections, exact adjacent banks, descending grades and shared rendering/collision geometry. Evaluate curves in local coordinates for distant-world precision. Add focused curve, seam, legacy and translation checks; verify existing lake-mouth, union and independent surface agreement behavior. Inspect clear-weather low-altitude lake-outlet views. Cached geometry does not grow in the measured regions; CPU results vary and are not a gameplay-performance claim. Preserve longer main stems, slower taper, render distance and streaming budgets. Advance ghost compatibility without deleting records. Larger shoreline polish, controlled foreground performance review, actual EST wiring and per-level generation remain unfinished/deferred.

- **10.883** Explore connected raw basin branches within the existing spill envelope and breach ceiling instead of sampling a full square of unrelated catchments. Preserve geographic tie-breaks and publish only complete plans. Add a five-node impassable-shoulder sampling regression. Fixed-seed water snapshots and the three-seed river-length review remain identical; measured cold catchment medians improve from 45–57 ms to 21–34 ms and graph-review CPU falls about 46%. Correct the comparison tool to load the historical routing core. Keep cache/render/worker/upload limits unchanged and preserve records with generation revision 11. This is a measured CPU optimization, not an FPS claim. Water artwork, controlled foreground performance review, actual EST wiring and per-level generation remain unfinished/deferred.

- **10.882** Enable connected basin drainage in the shared world generator. Bounded spills use canonical four-neighbour edges, accumulated runoff and non-rising grades; fixed-seed average main stems grow from 12.764 km to 52.484 km, about 4.1x, without increasing total formed river length. Reuse native edges for lake outlets, level broad turning trunks, keep lakes clear of lower channels, and grow safe pond arms instead of leaving clipped puddles. Rarer braids/deltas retain valid split/rejoin channels. Prepare cooperatively, including recreated upstream nodes whose terminal caches survived eviction. Migrate fixed-seed surface/outlet/pond fixtures, strengthen maximum-speed retirement checks against the actually scheduled layout, add a repeatable graph profile, and advance ghost compatibility without deleting records. Preserve the 8 km taper, render distance, cache caps, worker/upload limits, weather and flight handling. Cold generation is more expensive; shoreline polish and controlled foreground startup/travel/memory comparison remain unfinished. Actual EST reset wiring and per-level generation remain deferred.

- **10.881** Slow river source tapering across an 8 km transition instead of one roughly 2 km drainage edge. Cache longest formed upstream distance within existing node ownership and preserve shared junction widths. Match water triangle-edge tolerance to rendered Float32 checks, with a focused upper-surface regression. Add a River headwaters review destination and advance ghost landscape revision without deleting records. Keep river routes/frequency, lakes/coasts, render distance, and streaming budgets unchanged. This does not implement 4x average river length; coarse and independent spill-link prototypes were rejected after density and water-grade failures. Longer canonical drainage, water artwork, and controlled full-game performance comparison remain unfinished. Actual EST reset wiring and per-level generation remain deferred.

- **10.880** Replace global weather shuffling with seeded, slowly moving regional fronts and a reusable allocation-free sampler. Blend climate-aware rain, mountain snow, blizzards, fog, and storms into pooled cloud banks, directional distant sky coverage, visibility, lighting, water, and audio. Keep regional precipitation below its source layer and update sky movement smoothly between bounded coverage samples. N cycles existing presets plus Automatic, preserving authored locks and simulation-time pause behavior. Keep restrained lightning, reduced-motion suppression, flight handling, render distance, and fixed rendering budgets. Add regional continuity, deterministic sampling, precipitation ceiling, preset/lock, pause, bounded update, and failed-reseed checks. Record a 203 km terrain-review travel sample and same-machine atmosphere-only CPU comparison, without claiming a full-game performance improvement. Longer rivers, slower tapering, broader spill routing, water artwork, and controlled full-game comparison remain in progress. Actual EST reset wiring and per-level generation remain deferred.
- **10.879** Replace placeholder lake-outlet metadata with actual connections. Route optional lake streams over at most three existing downhill edges within 6 km to established water, preserve closed basins without compatible local routes, and reuse rivers already emerging from submerged nodes. Include lake tributaries in common junction grading and account for broad banks brushing lake shores. Share added geometry with terrain/collision/rendering, keep current rarity, render distance, and streaming caps, and advance ghost landscape revision without deleting saved records. Add outlet, query-order/eviction, duplicate-outlet, and lake-side-grade regressions plus a repeatable Lake outlet junction review destination. Record CPU costs and limited background visual inspection. Global depression/spill routing beyond this local connection pass, regional weather, and controlled foreground travel/memory review remain unfinished. Actual EST reset wiring and per-level generation remain deferred.

- **10.878** Resolve overlapping river ribbons into one visible surface instead of drawing competing coplanar panels. Preserve the physical upper envelope and select the deeper optical profile at level joins with stable identity tie-breaking. Add cooperative, cancellation-safe preparation, temporary spatial bins, and weak complete-result caching. Match mouth-cap bank depths, unify freshwater colors, and fade shallow optical detail per pixel at flight distance without changing water coverage or render distance. Retain width-dependent current strength. Add actual coverage/height/depth regressions for confluences, crossing grades, folded ribbons, generation order, cancellation, and the prior broad seed-1337 join. Record increased cold-build and geometry costs; no general performance or complete-water claim. Broader basin-spill routing, regional weather, and controlled foreground travel/memory review remain unfinished. Actual EST reset wiring and per-level generation remain deferred.

- **10.877** Share canonical river-mouth depth with receiving lakes instead of forcing a shallow strip at their join. Insert inlet samples along existing shoreline chords and add a separate shallow shoreline band to reduce radial color wedges without reshaping water footprints or changing surface levels. Preserve submerged channel beds through lake mouths. Keep preparation cooperative, reject seed changes, and publish only complete basin cache data. Add actual-mesh optical continuity, tile clipping, order/cancellation, and seed-change regressions. Record CPU/geometry costs and visual limitations: a triangular patch remains on a very wide bend, broader basin-spill routing and regional weather are unfinished, and no FPS or sustained-memory improvement is claimed. Actual EST reset wiring and per-level generation remain deferred.

- **10.876** Target the small ponds, not the major lakes: enlarge small basin footprints, vary one to three coves independently of basin size, retain rounded valley-aligned arms, and guard against terrain relief collapsing their area. Preserve sparse spawn selection and existing 64-point contours/caches/streaming budgets. Reject island holes that cross concave shores and incorrectly triangulate water over dry ground. Add a Small ponds terrain-review destination and focused footprint, shape, island, collision, and deterministic-generation checks. Advance ghost landscape compatibility without deleting records. Regional weather, broader basin-spill routing, and controlled foreground travel/memory review remain unfinished; actual EST reset wiring and per-level generation remain deferred.

- **10.875** Halve pitch/bank trim strength and delay correction until yaw and roll have both been released for two simulation seconds. Held inputs keep postponing trim; keyboard remaps and gamepads use the same control-axis gate. Pauses and invalid/no-op steps do not advance the delay; aircraft resets clear it. Update Controls and flight manual copy. Preserve pilot authority, flight handling, bounded weather response, collision, and all paused-system exclusions. Regional weather, broader basin-spill routing, and controlled foreground travel/memory validation remain in progress. Actual EST reset wiring and per-level generation remain deferred.

- Water-mouth correction in 10.874: use outward half-caps rather than full discs overlapping their own ribbons. This removes the striped semicircular flicker seen in first-person review. A shallow-water color transition remains; broader spill routing and foreground travel validation are not complete.

- **10.874** Grade wide tributaries through shared level confluence areas instead of letting overlapping channels climb before their endpoint. Retain compatible lake anchors and descending approaches. Verify actual water elevations over 409,878 probes across ten seeds and 250 regions. Blend mouth depth, flow, and material kind into receiving lakes; prevent carved dry inland shoulders and mixed shoreline triangles from drawing phantom sea-level sheets. Preserve shared surface collision, sparse coverage, width variation, render distance, and bounded streaming. Advance ghost compatibility without deleting records. Regional weather, weaker delayed flight assist, broader basin-spill routing, and the controlled foreground travel/memory review are still in progress; actual EST wiring and per-level generation remain deferred.

- **10.873** Share cached physical river triangles between carving, collision, and rendering, including source caps and lake-mouth clipping. Preserve canonical triangle diagonals across tile clipping, render sub-metre shoreline remnants, and use the same generated lake/island polygon for collision at every LOD. Resolve overlapping water by the highest drawn surface. Add independent actual-mesh checks across five seeds, reverse wet-point coverage, shoreline chords, and tile boundaries. Keep preparation cooperative and accelerate clipped-mouth queries with compact indices owned by existing reach lifetimes. Advance ghost landscape compatibility without deleting records. This fixes surface agreement, not all confluence grades or global basin-spill routing; regional weather and delayed/weaker flight assist remain in progress. Actual EST reset wiring and per-level generation remain deferred.

- **10.872** Enlarge small ponds and receiving lakes and replace oval shores with valley-aligned arms and asymmetric coves. Resolve lake levels against nearby lower drainage nodes. Favor longer connected watersheds over short terminal wedges and retain established tributary discharge downstream. Keep full carved width at river mouths, clip ribbons out of lake-owned surfaces, remove faceted macro-normal highlights and invisible bank water, and deduplicate stable reach identities after cache eviction. Add fixed-seed river tracing/scrubbing in overview, chase, and unobstructed first person. Check 21,971 downstream ends across five seeds and 125 regions, preserve bounded streaming budgets and render distance, and advance ghost compatibility without deleting records. This corrective batch does not complete global basin-spill routing or regional weather; biome polish, level redesign, and actual EST reset wiring remain deferred.

- **10.871** Match river surface/collision elevations to the upper covered channel at overlapping bends, instead of the nearest bank or an endpoint projected beyond its actual span. Keep the resolved bed submerged. Add direct barycentric comparisons against generated water triangles for three previously failing locations. Preserve river routes and visible water geometry, sparse coverage, width variation, render distance, and worker/upload budgets. Regional weather, further biome polish, level redesign, and actual EST reset wiring remain deferred.

- **10.870** Repair rare river height discontinuities where meanders cross higher neighboring lakes or emerge from the sea toward a higher inland water surface. Validate wet anchors and try at most six local detours while preserving shared node positions and endpoint directions. Check 68,093 river segments across 10 seeds and 490 regions for actual receiving water or matching downstream connections, add regressions for failing regions, and expose a repeatable River shoreline joins review destination. Advance ghost landscape compatibility without deleting saved progress. Preserve sparse water coverage, width variation, render distance, and worker/upload budgets. Regional weather, biome polish, level redesign, and actual EST reset wiring remain deferred.

- **10.869** Unify regional coast, lake, and drainage data across terrain carving, independent water geometry, and collision. Replace isolated sea ellipses with a seeded coast field and angular channels with curved, world-stable routes. Apply the revised land-first density target: about 19% of the earlier prototype's river length and 25% of its wet area on fixed review seeds, with rare braids/delta arms. Widen lowland rivers up to fourfold and taper headwaters smoothly. Keep formed rivers connected downstream, add compact receiving lakes at river-fed closed basins, and reject dry-ending delta arms. Smooth lake coves, triangulate island holes, reuse cross-region basin queries, and avoid promoting fully submerged seabeds unnecessarily. Retain streaming/depth fixes and render distance. Version ghost landscapes without deleting old records, favorites, or settings. Regional weather integration, biome polish, level redesign, and actual EST reset wiring remain deferred.

- **10.868** Stabilize rivers and lakes during streaming: retain opaque, depth-writing water on incoming, retiring, and restored tiles instead of double-blending overlapping transparent surfaces. Keep fallback water above its bed and behind replacement water. Evaluate detail distance once per fragment rather than interpolating nonlinear fades across changing LOD triangles; retain Low/distant texture-read limits. Make live wind affect ripple strength rather than multiplying elapsed texture phase. Preserve water geometry/levels, terrain generation, collision, render distance, and worker/upload budgets.

- **10.867** Animate menu entry, exit, and page changes with 200ms fades and subtle slides. Esc pause/resume, title/reference navigation, Controls/manual links, and settings categories share the same transitions. Overlap outgoing/incoming pages in one layout slot and disable pointer interaction on outgoing pages. Respect the OS and in-game reduced-motion preferences. Preserve native navigation and keyboard focus.

- **10.866** Reuse the startup screen for Launch flight and both Retry actions, with a 1.5 second minimum and the same fade into flight. Change the initial load caption to simply “Loading”; preserve its three second minimum and failure recovery.

- **10.865** Add a styled startup loading screen with fighter artwork, a scanning blue indicator, and a minimum three-second display. Fade into the complete launch UI with a subtle panel lift only after runtime/font readiness and a paint; block interaction with partially initialized controls. Expose existing startup recovery immediately on failure and respect reduced motion with a shorter, stationary fade. No gameplay or generation changes.

- **10.864** Make Free flight an open sandbox without mission objectives, bonus contracts, scoring events, combos, survey goals, ghosts, forced return, or completion on landing. Remove its Flight systems card and show FREE FLIGHT in the top-left badge. Hide selected-mode goals/records and scored crash-report sections; retain Fly again/New world, physics, standalone instruments, optional exploration navigation, and crash/water cinematics. Preserve existing saved mission data and normal mission behavior. EST reset wiring and per-mission world generation remain deferred.

- **10.863** Center and bound the launch panel with equal top/bottom spacing, adaptive mission-grid height, and internally scrolling columns on short windows. Move Takeoff brief below pilot rank and replace the one-line hint with three clear steps using live bindings. Replace the full-width favorites control and duplicate metadata stars with independent top-right navy/orange stars on regular missions in both pickers; preserve saved favorites, filtering, keyboard shortcuts, focus, and selection without nesting buttons. Update featured subtitles to “Explore freely” and “New mission daily.” Preserve challenge generation, rollover, flight behavior, and paused-system exclusions.

- **10.862** Reorganize both mission pickers with a fixed Free flight / Training orbit / Daily challenge row, browse controls beneath, and distinguished Random world pinned first in the scrollable grid. Use even orange selection borders. Filter/sort/count only ordinary missions; preserve selection, favorites, briefing, records, and native keyboard activation. Hide Weekly/Monthly and the Ops filter, repairing ordinary saved browsing selections without changing records or explicit legacy replays. Add a text-only, fixed-UTC-5 midnight countdown. Actual EST reset wiring and unique world-generation conditions are deferred; existing challenge generation and rollover are unchanged.

- **10.861** Fix terrain-streaming brightness flashes: keep terrain/weather and water shader callbacks/cache keys on cloned transition materials, and keep fallback coverage opaque and depth-writing until replacement coverage is ready. Cache fallback depth bias and restore normal fade state when a tile is wanted again. Plan from continuous aircraft position rather than snapped cell centers; add a bounded two-cell quadtree merge margin to reduce boundary churn. Preserve render distance, upload budgets, collision samplers, flight behavior, and paused-system exclusions.

- **10.860** Fix crowded mission/conditions text on crash and completion reports with a spaced metadata group and readable conditions/seed labels. Move Retry and New world into a separate bottom footer outside the scrollable report content and below both disclosure sections. Preserve button IDs, handlers, keyboard focus, and flight behavior. Update the lightweight debrief review to cover the reported metadata.

- **10.859** Correct the mismatched yaw/launch aircraft illustration style. Replace the narrow orthographic top view with a wide oblique fighter, sized like the approved pitch/roll diagrams. Share their exact translucent blue fill, outline weight, line joins, canopy fill, and detail opacity across all four drawings. Replace oversized chevrons with curved motion arrows, compact arrowheads, and rounded strokes. Preserve pitch/roll geometry, surrounding layout, bindings, and physics.

- **10.858** Redraw yaw and launch-screen aircraft with a shared static SVG top-view fighter, matching the detailed pitch/roll art. Add canopy, intakes, swept wings, twin fins, stabilizers, and nozzle detail without assets or runtime updates. Replace em dashes with regular hyphens in source, UI copy, tests, and documentation. Preserve controls, layout, palette, physics, and paused-system exclusions.

- **10.857** Redraw pitch and roll diagrams as distinct fighter side/front views with canopy, intakes, swept wings, tail fins, and a visible bank angle. Keep existing card dimensions, palette, labels, and static SVG rendering. Rename the launch kicker to “Flight Simulator.” No controls or physics changes.

- **10.856** Unify native course category/sort and preference dropdowns with navy popup panels, blue accents, pale-orange selection, bounded scrolling, and standard browser fallback. Rebuild all four in-game settings categories around the reference-page header, numbered sidebar, grouped cards, and fixed action/footer bars; retain every preference node and binding. Make Escape dismiss an open native picker before global pause handling and cover unsupported selectors. Reset content scroll when switching settings categories. Bound course-card columns to stop narrow-window horizontal overflow. Add preference/label preservation, stylesheet/fallback, key-routing, and scroll regressions; preserve flight physics and paused-system exclusions. Visually check both course dropdowns and all four settings categories, including expanded audio/key bindings, fullscreen/windowed layouts, keyboard selection, and picker Escape preserving pause. All 64 focused tests and the production build pass.

- **10.855** Rebuild Controls and Flight manual using the launch screen's navy/blue/pale-orange design, restrained vector axis/route diagrams, grouped live keyboard bindings, corrected controller mappings, and a linked six-chapter flight guide. Load the dedicated stylesheet through Vite, constrain diagrams and page width, and keep headers/footers fixed around independently scrolling content. Add cross-page navigation, title-opener Back/Escape restoration, pause preservation, listener cleanup, and reference/binding regressions. Preserve the launch layout, flight physics, and all paused-system exclusions. Visually inspect both pages at 1280×900, 1280×600, and the existing 765×932 window; check chapter jumps, expandable sections, cross-navigation, Back, and Escape. All 82 focused tests and the production build pass.

- **10.854** Remove the entire flight-warning category rather than hiding individual labels: delete its evaluator/tracker, obstacle lookahead probes, dedicated sounds, HUD fields/helpers/DOM, flare-specific vertical-speed emphasis, warning styles, and reserved grid slot. Preserve normal instruments, speed/engine status, navigation/glide guidance, mechanical gear cues, fuel behavior, flight physics, and collision checks. Replace obsolete warning tests with absence and live-HUD regressions; document the user-controlled removal in AGENTS and the roadmap.

- **10.853** Remove the camera-attached cockpit frame and canopy tint/streak/vignette overlay, including geometry/material allocation, DOM/CSS animations, HUD updates, and obsolete weather/intensity helpers. Preserve first-person seat/FOV/orientation, hidden aircraft/HUD, camera cycling, flight controls, and physics. Replace frame-presence tests with unobstructed-view/lifecycle and source-absence checks; update current documentation.

- **10.852** Give crashes a pause-safe 3.2-second impact cinematic before the debrief, with an initial slow-motion burst and a rising external camera pullback. Reuse the pooled land explosion and add a separate fixed-capacity instanced water spray/foam effect at the resolved surface level, with bounded Low and reduced-motion variants. Capture pre-impact velocity and results once; stop flight input/physics/scoring/ghost recording, hide the HUD, preserve impact audio without continuous flight beds, and cancel pending results/effects on retry, title, and disposal. Restore the preferred flight camera on reset. Add timing, finite-data, camera, water-height, pool/lifecycle, audio, and runtime-routing regressions. Browser pixel QA remains unverified under the existing access limitation; no FPS claim is made.

- **10.851** Remove Pull up and Low alt warnings, their audio/HUD cue identities and styles, sink/ridge prediction helpers and terrain probes, and low-clearance altimeter alarm styling. Keep numeric altitude telemetry, obstacle lookahead, landing flare/go-around, stall, gear, fuel, overspeed, collision detection, and flight handling. Add low-descent/ridge silence and neutral-altimeter regressions, and retain remaining warning-priority/hold coverage.

- **10.850** Remove blackout/redout veils, transition banners, and associated G-load tones while preserving load telemetry, scoring, and flight physics. Delete the entire vegetation/tree/rock prop factory, shader/material pools, placement samples, streaming rebuild/fade bookkeeping, and quality/adaptive controls. Remove obsolete feature claims and development recommendations from documentation, including historical notes; record an explicit user-controlled pause in AGENTS and the roadmap. Add absence, streaming/reset, worker, quality, and HUD/audio regression coverage. Deleted code remains recoverable in Git history; terrain, water, settlements, and weather remain in scope. No measured FPS improvement is claimed.

- **10.849** Remove the floating nose landing-light mesh, wingtip vapor, speed streaks, Mach cone, and visual sonic-boom ring, along with their materials, per-frame updates, and obsolete effect tests. Add model-state and runtime-removal regressions. Retain afterburner and nozzle response, animated gear, navigation/beacon lights, Mach-crossing sound/HUD, weather, ground/water wakes, and flight physics. Deleted effect code remains recoverable in Git history; no measured FPS improvement is claimed.

- **10.848** Rename player-facing flight attempts to missions across launch, Esc settings, course goals, results, copy/share actions, accessible descriptions, landing advice, and the first-mission commendation. Update current documentation and remove stale touch-support claims. Preserve internal identifiers, achievement IDs, serialized records, and replay links so existing progress remains compatible; no gameplay or layout changes.

- **10.847** Replace the long Esc-menu scroll with a desktop/fullscreen shell, fixed flight actions/footer, and one independently scrolling settings category at a time. Preserve preference nodes, category focus visibility, and lifecycle cleanup; hide key bindings, audio mixing, and resets behind native submenus. Shorten pause/help text without changing the launch screen. Remove the touch deck, touch input/hints, and phone-specific layout code. Limit speedometer accents, including overspeed, to blue/pale orange; remove residual green/turquoise from gauges, attitude/radar/flight-path markers, success notices, and debug UI. Replace the stretched bottom strip with a bounded navigation card while retaining direction, distance, approach guidance, and accessible descriptions. Automated behavior/structure/palette checks and production build are the verification boundary; new-layout browser pixel inspection remains unverified.
  Rebuild airspeed and engine command from scratch as paired digital cards with horizontal rails, a commanded-speed marker, boost/limit labels, and the shared panel/type treatment. Remove dial SVG/ticks/trigonometry, tower gradients/glows, and unused engine geometry writes. Preserve honest overspeed numbers, bounded rails, existing warning thresholds, ARIA meters, and cached DOM writes; cover malformed values and repeated-frame coalescing with real HUD adapter tests.

- **10.846** Rebuild the complete interface around a midnight-blue, ice-blue, and amber flight deck: new launch layout and vector airframe art, unified course cards and controls, grouped settings, responsive instruments, restrained cautions, compact touch utilities, and readable flight reports with expandable records/sharing. Give compass and navigation separate grid ownership to prevent short-screen overlap, preserve speed/glide in minimal mode, and make modal focus respect native disclosure visibility. No new assets, dependencies, polling, or flight-physics changes. Automated checks/build are the verification boundary; browser pixel QA remains outstanding under the existing access limitation.

- **10.845** Replace the one-shot briefing clock with bounded milestone coaching, preserve runway and Training Orbit gate-one advice, renew return and inbound-approach reminders once, prevent go-around/bounce renewals, distinguish free-flight exploration and emergency return, and describe automatic gear and device-specific power reduction accurately. Make the terrain seam fixture wait for bounded tile readiness instead of assuming a fixed frame count, retaining every height/normal assertion and always disposing its world resources.
- **10.844** Unify HUD glide advice and four-light PAPI angle bands and runway-local geometry, resolve altitude against the actual runway instead of the elevated spawn pose, suppress glide advice outside airborne inbound approaches, invalidate cached lights on runway translations and small threshold crossings, and cover rendered lens/HUD agreement on rotated elevated pads without changing flight physics or scoring.
- **10.843** Make cold hydrology and independent water assembly cooperative within the existing workerless frame budget, split routing/shoreline/clipping/normal preparation without changing geometry, preserve atomic catchment publication and seed rollback correctness, replace shared water scratch with bounded owned staging, and add independent legacy hashes plus cancellation/interleave tests and scoped CPU measurements.
- **10.842** Separate active sortie identity from next-course selection, pin retry records/debriefs/contracts/replay links to the actual resident world and Ops period, refresh long-open catalogs without background timers, scope historical replay pins to their own mode, protect active/replayed record families during retention, prevent historical completions from rewinding streaks, and restart retained missions after a failed replacement.
- **10.841** Simplify course cards while retaining full progress and flight records in a native expander, add first-circuit/next-medal/time-record/exploration goals, repair filtered-list tab stops and responsive keyboard navigation, keep selected-course identity explicit, synchronize Escape search clears, let catalog controls own their activation keys, and resolve seeded conditions and rotating Ops difficulty correctly.
- **10.840** Slice workerless terrain sampling across frame deadlines without reducing geometry or water detail, bound retained work to one cancellable tile, include that work in streaming telemetry, pin legacy payloads with independent byte hashes, and report CPU slice/phase costs alongside whole-tile timing.
- **10.839** Recover silent terrain and settlement workers with pause-safe active-update watchdogs, reuse bounded fallback queues, handle settlement message errors and reject late/duplicate replies, and add a server-free CPU terrain profiler with scoped measurement notes.
- **10.838** Make title and live takeoff/landing hints honor pitch and gear remapping, adapt briefing controls to meaningful keyboard/touch/controller activity without idle-device takeover, and preserve the briefing through pauses by counting simulated flight time.
- **10.837** Add targeted landing coaching and first-contact telemetry, score horizontal speed from the pre-impact snapshot, align flare/go-around warnings with the collision limit and remove the sink-rate cue gap, make results scroll on short screens, and add a world-free debrief review page.
- **10.836** Correct navigation ETA using velocity toward the target, make slow-approach trends independent of HUD cadence, reset guidance when switching gates or radar landmarks, and keep unavailable ETA labels consistent.
- **10.835** Repair release metadata and README controls, restore hydrology explanations stripped during file recovery, and reuse settlement queue distances with deterministic squared road-job ranking.
- **10.834** Refresh the roadmap and project overview, remove stale README chunk metadata, and align terrain streaming documentation with smooth fades.
- **10.833** Use squared lake spacing and basin separation checks while retaining deterministic hydrology placement.
- **10.832** Use squared regional-road connection range gates while retaining inclusive connection bounds.
- **10.831** Rank regional-road candidates with squared distances and document the shipped project systems.
- **10.830** Rank ready settlement plans and budget evictions with squared distances, preserving nearest-first loading and anchor displacement while removing per-frame streaming square roots.
- **10.829** Reuse the grounded speed already resolved for runway authority after orientation updates, preserving taxi handling while removing a duplicate fixed-step square root.
- **10.828** Defer PAPI approach-distance square roots until the aircraft is inside the landing corridor, preserving neutral fly-by lights while reducing per-tick runway work.
- **10.827** Gate airfield pad blend square roots with squared inner and outer bounds, preserving runway grading while reducing streamed terrain sampling work.
- **10.826** Fast-path pooled cloud fade distances at full-opacity and out-of-range bounds, preserving transition-band rendering while reducing atmospheric square roots.
- **10.825** Reuse settlement footprint radii and rank street clearance with squared distances, preserving procedural placement while reducing city-generation square roots.
- **10.824** Remove duplicate wind magnitude roots from HUD direction formatting while preserving calm thresholds and compass output.
- **10.823** Gate mission beacon opacity with squared distance at the close/far envelope edges, preserving visual falloff while reducing per-tick square roots.
- **10.822** Fast-path full-strength thermal cores before square roots, preserving lift falloff while reducing centered fixed-step pocket math.
- **10.821** Rank thermal route pockets with squared separation, preserving nearest-pocket selection while removing fixed-neighborhood square roots.
- **10.819** Rank radar candidates with squared range and materialize exact distances only for the six retained contacts, preserving HUD ordering while reducing refresh square roots.
- **10.818** Reject out-of-envelope wake altitudes before horizontal speed square roots, preserving pooled wake behavior while reducing high-altitude effect work.
- **10.817** Defer grounded-flight speed square roots until the aircraft is actually on the runway, preserving surface authority while reducing airborne physics work.
- **10.816** Rank air-traffic alerts with squared 3D separation and defer exact distance math until the nearest candidate wins, preserving warning behavior while reducing HUD polling square roots.
- **10.815** Defer exact obstacle-sweep distance math beyond the fixed 32-probe cap, preserving collision coverage while reducing long-segment square roots.
- **10.814** Defer exact contact-sweep distance math until the broad phase needs detailed probes, preserving collision coverage while reducing airborne sweep square roots.
- **10.813** Gate pooled landing scrub speed math before square roots below its activation floor, preserving touchdown effects while reducing rollout work.
- **10.812** Gate ground and water wake speed math before square roots when the pooled effects cannot activate, preserving wake thresholds while reducing render-loop work.
- **10.811** Use a squared home-airfield refuel gate, preserving the inclusive 75 m envelope while removing a fixed-step distance square root.
- **10.810** Gate warning lookahead speed math with a squared threshold, preserving terrain and obstacle cues while removing slow-flight HUD square roots.
- **10.809** Gate collision attitude and horizontal-speed math to real contact frames, preserving landing outcomes while reducing fixed-step work during normal airborne flight.
- **10.808** Reject out-of-radius thermal pockets with squared distance during fixed-step lift sampling, preserving the lift envelope while removing most pocket square roots.
- **10.807** Skip distant terrain-prop fade square roots while preserving the smooth near-field fade and opaque chunk alpha.
- **10.806** Skip far-gate proximity square roots with a squared envelope check, preserving the existing near-ring emphasis curve.
- **10.805** Reject out-of-range radar candidates with squared distance before the required contact distance is computed, preserving the inclusive boundary.
- **10.804** Assemble the live mission HUD label without temporary arrays or filter/join work, preserving bounded copy and truncation.
- **10.803** Use squared settlement radar range gates, preserving nearby landmark selection while removing bounded sweep square roots.
- **10.802** Reuse bounded climate-grid containers during terrain generation, reducing short-lived streamed-tile arrays while preserving deterministic geometry output.
- **10.801** Reuse one typed deterministic cell order for hydrology priority routing and drainage grading, reducing bounded catchment-build allocations without changing river output.
- **10.800** Cache conservative warped-shoreline bounds on generated basins and reuse them for pond, terrain, and water tile culling while retaining legacy fallback behavior.
- **10.799** Evaluate shared water distance fade curves once per vertex and reuse them across fragment stages, preserving thresholds while reducing repeated per-fragment distance work.
- **10.798** Keep the current and immediately previous roadmap chunks in shared version metadata, preventing stale README release references.
- **10.797** Reuse one horizontal-speed calculation across terrain and obstacle warning lookahead, preserving cue precedence while removing duplicate HUD math.
- **10.796** Reuse caller-owned terrain planner output during stream reschedules, preserving deterministic coverage while reducing short-lived tile-array and record allocations.
- **10.795** Index desired terrain leaves by pooled aligned quadtree roots, preserving LOD replacement fade dependencies while avoiding full desired-horizon scans during stream reschedules.
- **10.794** Preserve the ghost replay sample clock across long frame gaps, keeping interpolation cadence stable without adding samples or per-frame allocations.
- **10.793** Probe aligned quadtree ownership keys for terrain contact sampling, preserving the finest overlapping LOD surface while removing resident-tile scans on cell misses.
- **10.792** Query only aligned quadtree neighbors when preparing terrain LOD skirts, preserving seam coverage while avoiding four whole-horizon map scans per tile request.
- **10.791** Retain fractional pooled-traffic cadence time, preventing uneven render frames from slowing deterministic traffic contacts and desynchronizing radar or contract timing.

- **10.790** Reuse bounded shoreline clipping buffers for analytic basins, preserving clipped lake and sea geometry while removing per-edge arrays and intersection allocations during water builds.
- **10.789** Use a squared settlement-radius gate for point obstacle probes, preserving collision candidates while removing one square root per loaded plan.
- **10.788** Use squared range gates for pooled traffic rendering and radar collection, preserving alert distances while removing unnecessary square roots from bounded slot scans.
- **10.787** Remove comparison-only square roots from terrain LOD rechecks and settlement collision broad-phases, preserving thresholds while trimming hot-loop math.
- **10.786** Use squared-distance visibility and regional-road comparisons, preserving settlement and curved-road thresholds while removing repeated square roots from render-frame checks.
- **10.785** Fast-path repeated ground-cache coordinates through the most recent slot, reducing collision, camera, and normal-probe scans without changing cache bounds or sampler invalidation.
- **10.784** Cache normalized radar landmark names in pooled contacts and reuse an empty traffic list, preserving label updates while trimming duplicate string work during 10 Hz sweeps.
- **10.783** Cache completed terrain result keys and distances before sorting, preserving nearest-first uploads while removing repeated key construction and map lookups from the comparator.
- **10.782** Reuse retained settlement stream jobs across cell hops, refreshing their priority in place instead of cloning every queued record during fast flight.
- **10.781** Add a caller-owned terrain color path and use it during tile generation, removing the remaining per-vertex result tuple allocation while preserving the public color helper and palette output.
- **10.780** Route solid terrain palettes through caller-owned tuples, removing the base and weighted-candidate RGB allocations from streamed vertex coloring while preserving deterministic biome blends.
- **10.779** Reuse terrain palette tuples in place, removing short-lived RGB arrays from streamed vertex coloring while preserving blended biome output and draw budgets.
- **10.778** Collapse terrain contact-cache hits to one bounded map lookup, preserving cached misses while trimming repeated work when physics revisits streamed cells.
- **10.777** Remove recursive array allocations from terrain quadtree planning, preserving deterministic coverage while reducing garbage during rapid stream reschedules.
- **10.776** Keep hidden low-quality traffic contacts advancing in the simulation while trimming only their meshes, so radar, alerts, and traffic contracts never freeze when visual budgets change.
- **10.775** Keep the full deterministic traffic contact pool on radar and contracts while Low quality trims only visual instances, so graphics presets cannot change gameplay fairness.
- **10.774** Cache settlement stream-cell priority and distance before sorting, preserving landmark-aware ordering while removing repeated anchor resolution and distance work from the comparator.
- **10.773** Measure mission clearance across the full runway-width route corridor, keeping route briefings and validation honest when terrain rises under a wing.
- **10.771** Replace regional settlement link filtering and sorting with a bounded deterministic best-candidate scan, preserving sparse graph selection while reducing streaming-planner allocations.
- **10.770** Remove temporary numeric arrays from settlement plan, building, road, and point validation, preserving malformed-worker fail-closed behavior while reducing large-city reply checks.
- **10.769** Make settlement worker payload validation allocation-free across plans, buildings, roads, and road points while preserving fail-closed malformed-reply handling.
- **10.768** Consolidate settlement building, roof, civic-accent, and crown classification into one pass and scan plaza anchors directly, reducing large-landmark install allocations while preserving instance order and silhouettes.
- **10.767** Make terrain worker geometry validation allocation-free by replacing temporary bounds and attribute arrays with scalar and direct-key checks, preserving fail-closed malformed-payload handling.
- **10.766** Pool terrain-skirt numeric staging buffers and verify previously built skirts remain stable across reuse, reducing coarse-tile generation garbage without changing LOD seams.
- **10.765** Emit terrain skirt vertices directly instead of constructing per-edge point and triangle arrays, preserving LOD seam coverage and wet-edge behavior while reducing tile-build garbage.
- **10.764** Reuse analytic basin and river-ribbon polygon inputs plus round-cap points, removing repeated container allocations while preserving clipped water geometry and flow attributes.
- **10.763** Remove per-triangle water emission arrays from clipped terrain, analytic basin, and river ribbon geometry, preserving vertex attributes while reducing streamed water generation garbage.
- **10.762** Reuse fixed water-triangle clipping workspaces, removing per-triangle vertex, polygon, and intersection allocations while preserving clipped shoreline geometry.
- **10.761** Reuse synchronous water-mesh staging arrays before typed-buffer creation, reducing per-tile generation garbage without changing water geometry or GPU attributes.
- **10.760** Reuse the bounded basin list during terrain water-mesh setup, removing a per-tile generation allocation while preserving shoreline and water geometry.
- **10.759** Build terrain worker transfer lists with direct unique-buffer appends, removing temporary Sets and attribute arrays while preserving zero-copy geometry delivery.
- **10.758** Remove released regional-road jobs in place during settlement unloads, preserving road queue order while avoiding replacement-array allocations.
- **10.757** Reuse caller-owned river reach buffers and stamped deduplication during terrain generation, removing per-catchment Sets and per-tile array spreads without changing water detail or geometry.
- **10.756** Key protected settlement anchor planning to the job's pad snapshot, removing an extra global OpsPad allocation and preventing stale cache context during overlapping reseeds.
- **10.755** Invalidate the cached airfield obstacle frame when the shared OpsPad revision changes, preventing stale runway collisions after external pad updates without restoring per-probe allocations or trigonometry.
- **10.754** Remove protected settlement retry jobs in place, avoiding queue-array allocations while preserving anchor priority and retry ordering.
- **10.753** Cache the airfield runway frame used by swept obstacle probes, removing repeated pad copies and yaw trigonometry while preserving the aircraft collision envelope.
- **10.752** Cache settlement building yaw sine and cosine in the occupancy index, removing repeated trig work from collision rejection without changing placement rules.
- **10.751** Inline procedural settlement collision-axis probes, removing per-candidate angle arrays and closures while preserving exact placement and overlap rules.
- **10.750** Avoid temporary empty-bucket arrays while populating procedural settlements, reducing generation garbage without changing placement, collision, or silhouette rules.
- **10.749** Remove transient iterator and slot-array allocations from terrain worker dispatch and reseed cancellation, preserving bounded streaming behavior under rapid travel and world resets.
- **10.748** Reject empty or non-finite optional aircraft models before replacement, keeping the procedural F-35 fallback intact and leak-free when an external asset is malformed.
- **10.747** Start brand-new pilots in Training Orbit when no course preference exists, preserving saved Random selections and replay/custom-seed launches.
- **10.746** Make Training Orbit a dependable onboarding route with locked clear midday conditions, while Random and advanced courses retain their full weather and time variety.
- **10.745** Add a restrained single-mesh canopy frame to cockpit view, keeping first-person flight grounded without restoring the oversized cockpit geometry or adding per-frame work.
- **10.744** Reuse the terrain scheduler's desired-key set across focus and LOD reschedules, reducing transient allocations during fast travel without changing queue priority, retirement, or coverage behavior.
- **10.743** Cache immutable river-reach segment metrics at generation time so repeated terrain samples avoid recomputing deltas and lengths across channel, shoulder, and delta checks, with geometry and water regression coverage.
- **10.742** Short-circuit boolean hydrology tile queries so terrain streaming can detect river intersections without materializing a reach-result array, while preserving detailed reach enumeration and adding cross-seed equivalence coverage.
- **10.741** Broaden Alpine valley shoulders and bound mountain uplift so tall ranges stay flyable instead of forming needle walls, with focused continuity coverage for alpine and green terrain.
- **10.740** Keep the first-sortie flight briefing hint aligned with the selected Arcade or Conventional keyboard control layout.
- **10.739** Keep keyboard direction banners and axis documentation aligned with the selected Arcade or Conventional control layout.
- **10.738** Add a persisted Arcade or Conventional keyboard control layout, keeping the default A/D yaw and Q/E roll scheme while allowing pilots to put roll on A/D and yaw on Q/E with live labels and focused input coverage.
- **10.737** Cache each catchment's unique river-reach list so repeated terrain and water generation queries avoid flattening spatial bins and allocating a temporary deduplication set.
- **10.736** Harden basin shoreline distance queries against malformed geometry and coordinates so invalid hydrology payloads fail closed outside water instead of poisoning terrain or water clipping.
- **10.735** Cache flight-log HUD aria text with its distance and G-load buckets, removing repeated live-update string and array work without changing visible telemetry.
- **10.734** Harden obstacle point and segment queries against malformed coordinates and padding so invalid collision telemetry fails closed before settlement or airfield broadphases.
- **10.733** Harden landing classification against malformed pitch, bank, up-vector, and pad-state values so corrupt contact payloads fail closed before safe outcomes are awarded.
- **10.732** Pool terrain weather snapshots across reads, removing avoidable diagnostic and HUD allocations while preserving normalized rain and snow values.
- **10.731** Harden landing classification against malformed impact scalars, surface kinds, gear flags, and terrain normals so corrupt contact telemetry fails closed without throwing through the flight loop.
- **10.730** Reuse a caller-owned collision outcome in fixed-step landing checks, removing one result-object allocation per physics tick while preserving the public classifier helpers and outcome semantics.
- **10.729** Make mission startup retry one malformed authored route with a canonical orbit fallback, exposing the fallback in the briefing and preserving a playable gate circuit without adding frame-time work.
- **10.728** Add a low-cost analytic water-body variation field so distant rivers, lakes, and seas keep broad visual breakup after fine texture detail fades, without adding a texture fetch or draw call.
- **10.727** Cache grounded terrain normals across short unchanged taxi poses, refreshing after 4 m of movement or a sampler revision so landing-slope checks stay accurate without four extra terrain probes every physics tick.
- **10.726** Add persistent Clear, Cloudy, Fog, Rain, Storm, Snow, and Night course-condition filters to the title and pause pickers, allowing night routes to overlap their weather condition without rebuilding worlds.
- **10.725** Carry the cached terrain normal into non-impact landing classification so over-limit grounded slopes fail as a slope crash without adding airborne contact sampling.
- **10.724** Add persistent Approach, Range, Precision, and Climb course-focus filters to the title and pause pickers, derived from authored route profiles without rebuilding worlds.
- **10.723** Add persistent Relaxed, Standard, and Technical course filters to the title and pause pickers, with bounded counts, explicit empty states, and focused regression coverage.
- **10.722** Remove avoidable settlement queue comparator closures during kilometre-cell crossings and add caller-owned terrain streaming telemetry for allocation-free debug profiling, with regression coverage for the stats contract.
- **10.721** Harden active terrain fade invalidation so a desired-tile removal between stream schedules reactivates its chunk for disposal and clears cached contact ownership without restoring the all-resident per-frame scan.
- **10.720** Keep settled distant terrain out of the per-frame fade scan, refreshing all targets only after stream or LOD focus changes while preserving near props, replacement fences, and fallback retirement coverage.
- **10.719** Align hidden debug flight telemetry with the authoritative engine state so nonlinear target speed, resolved lever, and afterburner lockout stay truthful, with regression coverage for invalid target values.
- **10.718** Remove the temporary resident-chunk array from terrain diagnostics and prefer the smallest desired tile during overlapping LOD replacements, with regression coverage for coarse-to-near ownership.
- **10.717** Route normal gate guidance through the active camera projection, fixing the mirrored cockpit left/right cue while preserving the existing bounded HUD and navigation paths.
- **10.716** Add a cached target-speed marker to the live IAS dial, clamped to the visible envelope so current airspeed and ENG% equilibrium are readable without new geometry, draw calls, or per-frame DOM churn.
- **10.715** Show the engine's level-flight target speed beside ENG%, with cached knots formatting and accessible text so the arcade speed model is readable without changing flight physics.
- **10.714** Move night-storm fog readability to the atmosphere boundary that owns the final fog colour, preserving the sky background and preventing lightning amplification while keeping the update allocation-free.
- **10.713** Couple the pooled terrain fog horizon to normalized daylight, cloud, rain, and snow state so weather transitions keep landforms readable without adding geometry, draws, or per-frame allocations.
- **10.712** Reuse stable settlement weather and lighting snapshot objects across reads, removing accessor allocations while keeping normalized values current for diagnostics and HUD integrations.
- **10.711** Pool settlement stream-cell staging containers and sort the live queue in place, removing temporary wanted sets, retained arrays, and mapped key lists during fast travel without changing settlement priority or eviction behavior.
- **10.710** Drain mixed terrain retirement batches completely after swap-pop removal, preventing a waiting LOD replacement from skipping neighboring disposable fallbacks until a later frame.
- **10.709** Reduce terrain streaming fade overhead by removing per-tile callback allocations and batching contact-cache invalidation across retiring and removed chunk batches.
- **10.708** Invalidate every cached terrain-cell ownership entry before unloading or disposing streamed geometry, preventing collision and radio-altitude probes from resurrecting dead LOD surfaces.
- **10.707** Synchronize runtime, README, changelog, and release-check metadata so the advertised roadmap chunk matches the latest shipped changes.
- **10.706** Cache deterministic city and village anchor-cell selection per world and airfield context, avoiding repeated climate scoring during settlement streaming.
- **10.705** Normalize malformed flight axes and boolean controls before fuel, engine, physics, and visual systems consume them, keeping stale input payloads finite and fail-closed.
- **10.704** Bound stale fuel capacity values to the normalized 0–100 tank range so malformed saves cannot distort fuel fractions or refuel behavior.
- **10.703** Reject malformed afterburner, heat, and daylight values in DRY RUN, THERMAL CONTROL, NIGHT FLIGHT, and night-landing rewards so impossible scalar telemetry cannot farm bonuses.
- **10.702** Reject negative fuel fractions in the DEADSTICK contract so impossible telemetry cannot complete the empty-tank objective or diverge from its landing payout.
- **10.701** Require an explicit boolean airborne state across stunt and altitude milestones, thermal lift, and water-contact classification, preventing malformed truthy payloads from changing scored progress or ditching outcomes.
- **10.700** Require an explicit boolean airborne state across every event-driven contract recorder, preventing malformed truthy payloads from farming water, weather, terrain, distance, and high-speed objectives.
- **10.699** Normalize bounded radar landmark identities during RADAR RUN arrival checks so long generated IDs can complete the lock-then-arrive contract consistently.
- **10.698** Route fixed-step contract dispatch through the explicit airborne state, preventing fast runway rolls from earning low-level, speed-band, or storm progress and failing closed on malformed airborne values.
- **10.697** Make settlement destination rewards distinct per streamed landmark ID within a sortie, preventing repeated arrivals from farming score or inflating SCOUT progress while preserving RADAR RUN's lock-then-arrive flow.
- **10.696** Harden touch, ghost replay, and streamed-settlement visibility boundaries so malformed truthy values cannot leak visual layers across title, cockpit, menu, or flight states.
- **10.695** Normalize RadarSystem reduced-motion input to an explicit boolean, preserving the full contact budget when malformed runtime values reach the visual boundary.
- **10.694** Bound the radar discovery ledger with a FIFO eviction window, preserving one-shot landmark cues while preventing infinite-world exploration from retaining every discovered ID forever.
- **10.693** Normalize reduced-motion setters to strict booleans across visual systems and make CameraSystem ignore late calls after disposal, preventing malformed preference values from enabling effects or reviving torn-down state.
- **10.692** Cache Atmosphere's pooled weather snapshot between weather mutations and simulation updates, removing duplicate same-frame profile and wind blending work without changing live transition behavior.
- **10.691** Keep same-target weather requests idempotent during an active front transition, preventing repeated route/UI reconciliation from restarting weather shifts while preserving explicit instant snaps.
- **10.690** Harden pooled water-wake teardown and reduced-motion transitions so late lifecycle calls are no-ops after disposal and active ditch splashes clear immediately when motion is reduced.
- **10.689** Reuse the aircraft's fixed-step ground-height cache during collision classification, removing a duplicate terrain sampler query from every airborne near-ground check.
- **10.688** Make the version checker validate the README recent-changes marker, preventing stale roadmap metadata from shipping after a commit lands.
- **10.687** Stabilize tied radar contacts with deterministic landmark identity and position ordering, preventing crowded city and village labels or target cycling from reshuffling when streamed source order changes.
- **10.686** Replace capped settlement point probes with a bounded segment-vs-building sweep, preventing long physics steps from tunneling through loaded city or village buildings while retaining the cheap airfield fallback path.
- **10.685** Preserve insertion order when removing a streamed settlement from the bounded collision-plan view, keeping equal-distance radar landmarks stable after eviction.
- **10.684** Reuse the bounded settlement collision-plan view for building-budget totals and radar landmark snapshots, removing more streamed-map iterator churn without changing placement, eviction, or landmark order.
- **10.683** Keep a bounded collision-plan array alongside streamed settlements so swept obstacle checks avoid allocating a `Map` iterator on every physics step while retaining the existing settlement lookup map for streaming and UI work.
- **10.682** Add a conservative segment-level settlement broadphase to swept obstacle checks, skipping repeated building-bucket probes when a high-speed flight path misses every loaded landmark while preserving exact nearby collision results.
- **10.681** Remove the per-update obstacle-probe closure from flight warnings, preserving near/mid/far early exit and coordinates while keeping the HUD lookahead allocation-free.
- **10.680** Reuse one caller-owned control-surface target record across aircraft fixed steps, removing steady-state target-object allocations while preserving the public helper and all articulation values.
- **10.679** Reuse caller-owned climate records and static probe layouts during procedural airfield searches, removing transient allocations from slope, coastal, departure, footprint, wet-neighbor, and pad validation without changing deterministic candidate rules.
- **10.678** Cache successful natural airfield pads per world seed inside a bounded 24-entry window, avoiding repeated deterministic spawn searches on retries while leaving active-pad and non-default searches uncached.
- **10.677** Add a bounded emergency airfield for first-boot world generation, so pathological terrain seeds still produce a playable recovery pad while committed worlds retain transactional reseed rollback.
- **10.676** Refresh the pooled rain line buffer on world reseed so active storms cannot flash stale streaks while keeping the steady-state update allocation-free.
- **10.675** Seed pooled rain placement and speeds from the active world so storms vary per world while keeping the existing draw budget and allocation-free frame updates.
- **10.674** Remove unseeded startup and audio randomness so pre-reseed atmosphere state and procedural noise remain repeatable without adding per-frame work.
- **10.673** Make the existing runway asphalt respond to rain and snow with bounded roughness and tint changes, improving wet and frost approach readability without adding geometry or draw calls.
- **10.672** Add a bounded cached fill to airfield structure materials so hangars, towers, and apron shells remain readable in cloud and night contrast without adding lights, meshes, or draw calls.
- **10.671** Seed pooled snow motion and placement from the active world so retries and replay/debug captures keep the same precipitation without adding draw calls or per-frame allocations.
- **10.670** Keep pooled snow above the aircraft anchor, lower its peak transparent overdraw, replace terrain/water fade dithering with smooth blends so runway-level storms and streamed transitions stop veiling the ground with white static.
- **10.669** Add a bounded cloud-driven airframe fill so overcast daylight keeps the stealth silhouette readable without brightening clear daytime scenes or adding lights, meshes, or draw calls.
- **10.668** Gate distant and Low-quality water roughness sampling behind the shared detail and distance budget, removing invisible normal-texture fetches without changing the water look up close.
- **10.667** Give river ribbons a bounded local flow signal derived from channel width and grade, so streams, main channels, and steep reaches no longer share one uniform shader response without adding geometry or draw calls.
- **10.666** Preserve authored descending approach profiles while solving terrain clearance, so base-to-final routes no longer get flattened into monotonic climbs.
- **10.665** Make live navigation guidance fully screen-reader complete by exposing target range, altitude, trend, ETA, and approach cues, and clear hidden navigation semantics instead of leaving stale output behind.
- **10.664** Add cue-specific warning descriptions to the HUD accessibility label so screen readers distinguish terrain, flare, go-around, gear, fuel, and speed warnings.
- **10.663** Carry bounded warning identity into the HUD so `LOW ALT`, `FLARE`, and `GO AROUND` receive distinct visual treatment without extra render-loop work.
- **10.662** Give `LOW ALT` a distinct restrained descending cue so terrain proximity does not collapse into the generic warning tone.
- **10.661** Give `GO AROUND` and `FLARE` landing guidance distinct restrained edge cues instead of collapsing both into the generic warning tone.
- **10.660** Give low and empty fuel warnings a distinct restrained edge cue instead of collapsing them into the generic warning tone, without changing hysteresis or audio cadence.
- **10.659** Map standard gamepad D-pad left to edge-triggered sortie reset, completing controller recovery parity without changing the 30 Hz poll budget.
- **10.658** Add an edge-triggered `P` pause shortcut for keyboard pilots, routing through the existing pause queue without changing Escape modal behavior or adding frame work.
- **10.657** Reflow the touch utility deck into a compact phone layout, preserving large-screen controls while keeping the HUD visible on narrow and very small screens.
- **10.656** Add debounced controller link cues so pilots see when a gamepad connects or disappears, while failed polls still clear flight input immediately.
- **10.655** Fail closed on malformed or partially disconnected gamepad payloads, clearing stale axes and utility edges instead of throwing through the animation loop.
- **10.654** Map the standard gamepad Start edge to the existing pause queue so controller pilots can freeze flight without keyboard input, preserving the 30 Hz poll budget and edge-safe disconnect cleanup.
- **10.653** Add an edge-triggered PAUSE action to the touch flight deck, routing through the existing pause menu and clearing held controls before freezing simulation.
- **10.652** Add an edge-triggered RESET action to the touch flight deck so mobile pilots can restart a sortie after a crash or bad approach, reusing the existing reset queue without per-frame polling work.
- **10.651** Lift coarse/fine terrain skirt normals toward a soft upward blend so LOD crack covers stop reading as dark hairline seams, without adding geometry, draws, or runtime work.
- **10.650** Complete touch replay parity with edge-triggered GHOST visibility and COPY seed/replay-link actions, reusing existing bounded queues without per-frame work.
- **10.649** Complete the touch utility deck with edge-triggered WX weather-cycle and AUDIO mute controls, reusing the existing queues without adding simulation-loop polling or allocations.
- **10.648** Add an edge-triggered RADAR target-cycle button to the touch deck, reusing the existing radar queue so mobile pilots can lock nearby settlements and traffic without per-frame polling work.
- **10.647** Lower and narrow the procedural F-35 canopy crown so the chase silhouette reads as a sleek stealth jet instead of a tall bubble cockpit, with no new geometry or draw calls.
- **10.646** Add a touch stability-assist toggle, reusing the existing one-shot input queue so touch pilots can enable gentle trim without adding per-frame work or changing keyboard/gamepad behavior.
- **10.645** Add standard-gamepad utility actions for trim assist, mute, weather, ghost, and radar target cycling, with edge-safe disconnect/error cleanup so stale button presses cannot leak across polls or pauses.
- **10.644** Complete standard gamepad flight parity with held left-bumper speed brake plus edge-triggered X gear and Y camera actions, reusing the existing input queues without adding simulation-loop allocations.
- **10.643** Add a held speed-brake action to the touch flight deck, merging it with the existing keyboard brake path so touch approaches can shed speed without adding per-frame work or changing desktop controls.
- **10.642** Add camera-view and landing-gear edge actions to the touch flight deck, reusing the existing one-shot input queues so touch pilots can complete the full flight loop without changing desktop controls or per-frame allocations.
- **10.641** Drive existing airfield windows, hangar bay, flood heads, tower beacon, and apron lamps from cached daylight/weather contrast so night operations stay readable without new lights, meshes, or draw calls.
- **10.640** Add a weather-aware cool airframe fill at low daylight so storm clouds, rain, and snow preserve the F-35 silhouette without brightening clear nights or adding dynamic lights.
- **10.639** Raise only the far terrain grid from six to eight samples so rounded mountain landforms keep a smooth horizon silhouette without promoting distant tiles to mid-range detail.
- **10.638** Soften peak rain and snow presentation with lower-contrast pooled materials, shorter rain streaks, and smaller feathered snow sprites without changing precipitation budgets or draw calls.
- **10.637** Fade settlement facade windows and panel rhythm with view distance so close buildings stay readable while distant skylines stop shimmering, without adding instances or draw calls.
- **10.636** Break up river shading with darker low-saturation water, broad surface variation, and restrained flow highlights so channels stop reading as uniform cyan ribbons without adding geometry or draw calls.
- **10.635** Increase only the stormy-night readability lift so rain and cloud cover preserve terrain and aircraft silhouettes without brightening clear nights or lightning flashes.
- **10.634** Replace sharp lowland grass cones with rounded instanced ground-cover clumps so snow and weather shading cannot turn smooth green terrain into white spike fields.
- **10.633** Cache resolved land/water contact surfaces alongside frame-scoped heights so repeated aircraft probes reuse rendered surface kind without stale values across terrain revisions.

## v0.12.0 - 2026-09-22

### Ship

- **10.630** Remove transient `Set` allocations from padded multi-bucket settlement collision probes by using stamped collision candidates, reducing hot-path garbage without changing obstacle results.

- **10.629** Fail closed on malformed terrain and settlement worker replies, returning active jobs through synchronous fallback instead of throwing or leaving streaming slots blocked.

- **10.628** Reuse the fixed-step aircraft ground sample for terrain warning lookahead, removing a duplicate current-point climate query at the HUD cadence while preserving analytic fallback behavior.

- **10.627** Prevent a synchronous terrain-worker post failure from duplicating the tile that the worker pool already requeued for synchronous fallback.

- **10.626** Make terrain sampler registration owner-aware so stale world teardown cannot clear the newer world's contact, height, or surface callbacks during overlapping rebuilds.

- **10.625** Make settlement worker construction fail closed so CSP or browser worker startup errors preserve synchronous settlement generation instead of aborting world creation.

- **10.624** Harden settlement worker dispatch so synchronous structured-clone or worker-post failures terminate the broken worker, requeue the active job, and fall back without throwing through the frame loop.

- **10.623** Make the input manager terminal after disposal, preventing late keyboard, gamepad, or touch state from re-entering a torn-down flight runtime.

- **10.622** Make the terrain worker pool terminal after disposal, preventing post-shutdown quality changes from recreating workers or accepting new jobs.

- **10.621** Make terrain streaming teardown idempotent, preventing repeated shutdown paths from disposing shared GPU materials more than once or touching an already-detached scene.

- **10.620** Expand deterministic thermal sampling to a fixed 3x3 cell neighborhood, keeping diagonal lift pockets reachable at streamed-cell corners without allocating in the flight step.

- **10.619** Normalize render-quality requests across aircraft, radar, and pooled flight effects, keeping malformed runtime values inside the shared visual-budget contract.

- **10.618** Normalize direct camera and settlement render-quality requests, keeping malformed runtime values from changing occlusion budgets or bypassing the shared detail envelope.

- **10.617** Normalize direct air-traffic render-quality requests before sizing pooled silhouettes, contrails, and beacons, so malformed runtime values cannot silently select the High traffic budget.

- **10.616** Normalize malformed World render-quality requests before applying the shared terrain, settlement, traffic, and atmosphere envelope, keeping invalid runtime values from selecting an unintended quality budget.

- **10.615** Normalize the shared weather propagation candidate before change detection, so malformed precipitation, daylight, cloud, and wind values fail closed without freezing stale terrain or reapplying shader uniforms every frame.

- **10.614** Fail closed on malformed settlement weather inputs so non-finite precipitation and daylight cannot poison city, village, or road shader uniforms.

- **10.613** Fail closed on malformed terrain weather inputs so non-finite rain, snow, cloud, and wind values cannot poison streamed terrain or water shader uniforms.

- **10.612** Tie terrain horizon fades to the active render-quality radius so Low mode eases its shorter stream edge instead of popping fully opaque tiles at the cutoff.

- **10.611** Deduplicate malformed seeded-world retention manifests by seed identity, preserving the newest touch instead of wasting bounded record slots.

- **10.610** Clear stale explicit-seed identity when course selection changes through another tab or a storage reset, keeping the next random launch on the shared bounded record key.

- **10.609** Keep the live HUD BUFFET cue on the ungated weather drive so gear damp restrains camera and airframe motion without stealing the weather read on approach.
- **10.608** Prefer BUFFET over SHIFT in the compact weather row when both would show, keeping the live handling cue readable.
- **10.607** Hold the HUD BUFFET cue through a hysteretic exit floor so gear damp and weather noise cannot flash the compact weather label.
- **10.606** Quiet storm buffet camera drive when the aircraft is crashed, matching the airframe path that already settles on impact.
- **10.605** Bound explicit seeded Infinite World score and ghost families to the newest twelve worlds, pruning linked local records without touching authored or ordinary-random history.
- **10.604** Isolate explicitly seeded Infinite World score and ghost records by seed while preserving the bounded shared bucket for ordinary random flights.
- **10.603** Include bounded bonus-contract status, instruction, and progress in copied sortie recaps so shared results retain the optional objective.
- **10.602** Mark unfinished bonus contracts as failed in crash debriefs, keeping interrupted objectives from appearing open after a crash.
- **10.601** Preserve the active bonus contract in crash debriefs, including its bounded progress and instruction, so failed sorties still explain the optional objective.
- **10.600** Validate generated mission routes before pooled gate placement, failing cleanly on malformed points, degenerate legs, over-capacity routes, or lost terrain clearance.
- **10.599** Defer the renderer and flight runtime behind a tiny boot entry so the title screen can paint before Three.js and terrain code download.
- **10.598** Harden ghost visibility and stability-assist fallbacks so malformed runtime values cannot bypass boolean preference contracts.
- **10.597** Harden render-quality fallback resolution so malformed graphics presets cannot leak into renderer setup.
- **10.596** Normalize course IDs before persisting selection state so forged runtime values cannot poison the launch catalog.
- **10.595** Feed the authoritative aircraft engine output into flight audio so rumble, playback rate, and turbine whine cannot drift from afterburner physics or plume power.
- **10.594** Derive the public course ID type from the authored runtime catalog and regression-test catalog uniqueness so new roadmap entries cannot drift out of storage and picker validation.
- **10.593** Fail closed on malformed mission route profiles and modifiers before route generation, keeping replayed mission state inside the authored catalog.
- **10.592** Keep Atmosphere's public weather state synchronized with the normalized director profile when malformed runtime IDs arrive.
- **10.591** Fail closed on malformed replay or course weather IDs so the director always resolves a valid authored profile instead of indexing undefined data.
- **10.590** Derive the weather identifier type from the cycle catalog so front order and keyed weather tables cannot drift as new conditions are added.
- **10.589** Derive the course-picker category type from its runtime catalog so filter normalization, labels, and rendering cannot drift.
- **10.588** Derive the course-picker sort type from its runtime whitelist so new sort options cannot drift between compile-time and persisted-value validation.
- **10.587** Consolidate course-picker sort validation into one typed whitelist so normalization, rendering, and sorting cannot drift.
- **10.586** Add bounded Best precision streak sorting to the course picker, using cached precision records without changing authored order for ties.
- **10.585** Add bounded Hardest negative G sorting to the course picker, using persisted negative-load records without changing authored order for ties.
- **10.584** Add bounded Highest G sorting to the course picker, using persisted peak-load records without changing authored order for ties.
- **10.583** Add bounded Most destinations sorting to the course picker, using persisted landmark-discovery records without changing authored order for ties.
- **10.582** Add bounded Most waterways sorting to the course picker, using persisted river, lake, and sea records without changing authored order for ties.
- **10.581** Add bounded Most biomes sorting to the course picker, using persisted biome-discovery records without changing authored order for ties.
- **10.580** Add bounded Best contract streak sorting to the course picker, using persisted contract-streak records without changing authored order for ties.
- **10.579** Add bounded Best run streak sorting to the course picker, using persisted streak records without changing authored order for ties.
- **10.578** Add bounded Most contract wins sorting to the course picker, using persisted contract records without changing authored order for ties.
- **10.577** Add bounded Most discoveries sorting to the course picker, combining persisted destination, biome, and waterway records without changing authored order for ties.
- **10.576** Add bounded Most stunts sorting to the course picker, using persisted stunt-roll records without changing authored order for ties.
- **10.575** Add bounded Best approach sorting to the course picker, using persisted runway-approach records without changing authored order for ties.
- **10.574** Add bounded Best combo sorting to the course picker, using persisted clean-flight combo records without changing authored order for ties.
- **10.573** Add bounded Highest altitude sorting to the course picker, using persisted peak-altitude records without changing authored order for ties.
- **10.572** Add bounded Best landing sorting to the course picker, using persisted landing-quality records without changing authored order for ties.
- **10.571** Add bounded Fuel reserve sorting to the course picker, using persisted fuel records without changing authored order for ties.
- **10.570** Add bounded Top speed sorting to the course picker, using persisted peak-speed records without changing authored order for ties.
- **10.569** Add bounded Longest flight sorting to the course picker, using persisted distance records without changing authored order for ties.
- **10.568** Add a bounded distance, top-speed, altitude, and fuel flight-log line to course cards for quick repeat-run comparison.
- **10.567** Show each course's persisted best sortie style on picker cards so repeat runs have a visible flying identity.
- **10.566** Lazy-load HUD, results, menu, and course-picker surfaces in parallel during boot, cutting the initial entry while preserving startup failure handling.
- **10.565** Move the title and pause course-picker UI into its own cacheable chunk, trimming the initial entry without changing boot behavior.
- **10.564** Add a bounded Mastered course-picker filter for Legend-tier routes so completed progression stays easy to revisit.
- **10.563** Surface bounded contract-win and contract-streak records on course cards so repeat task progression is visible before launch.
- **10.562** Surface each course's persisted mastery tier on picker cards and add a bounded mastery sort so long-term progression is visible before launch.
- **10.561** Show compact Relaxed, Standard, or Technical difficulty tags on course cards so picker sorting has visible context.
- **10.560** Add stable difficulty sorting to the course picker, using authored route profiles without rebuilding terrain or changing catalog order for ties.
- **10.559** Raise the bounded fixed-step catch-up budget so normal 10 FPS frames preserve flight timing without allowing long hitches to spiral.
- **10.558** Add an Unplayed course filter so the expanding catalog can surface untouched routes without changing history or storage limits.
- **10.557** Add bounded Most runs sorting to the course picker, keeping repeat practice routes easy to find while leaving unflown courses at the end.
- **10.556** Add bounded best-time sorting to the course picker, keeping fastest completed runs easy to find without changing authored order or storage limits.
- **10.555** Add Tundra Ops, a frozen-lake snow route with a dedicated cold-weather contract and replay identity.
- **10.554** Add Frostline Ops, a snowbound glacier climb that combines weather, contract, replay, and scoring systems.
- **10.553** Add Rift Ops, a fog-bound canyon strike that combines authored route clearance with the bounded contract, replay, and scoring systems.
- **10.552** Add Volcanic Ops, a storm-locked volcanic climb with the existing bounded contract system.
- **10.551** Throttle static title, pause, and results rendering to 30 Hz while keeping live flight and state transitions immediate.
- **10.550** Cache streamed terrain cell ownership for repeated contact probes with bounded invalidation on LOD replacement.
- **10.549** Keep the title and pause course-picker search synchronized during a session with a bounded, non-persistent query.
- **10.548** Persist and synchronize the course-picker category and sort without expanding flight or storage budgets.
- **10.547** Suspend hidden air-traffic simulation between sorties and refresh its pooled presentation immediately when flight resumes.
- **10.546** Show the next medal threshold in completed-run debriefs for an immediate repeat target.
- **10.545** Add bounded Catalog, Best score, and A–Z sorting to the course picker.
- **10.544** Add bounded personal-best gains and score gaps to completed-run debriefs.
- **10.543** Show the next finite medal target on scored course cards so repeat runs have an explicit progression goal.
- **10.542** Preserve player-defined newest-first ordering in Recent and Favorites course filters.
- **10.541** Show the bounded best score directly on launch and pause course cards so repeat attempts have a clear target.
- **10.540** Show route, weather, and contract context inline on course picker cards.
- **10.539** Surface best-run course stats directly on launch and pause picker cards.
- **10.538** Add a bounded Copy sortie summary action to results for shareable performance recaps.
- **10.537** Surface existing course medals, mastery badges, and precision streak records in the launch picker.
- **10.536** Replace the static launch hint with bounded contextual takeoff, gate, and landing guidance.
- **10.535** Add a safe Reset settings action that restores flight preferences without touching progression or course records.
- **10.534** Add bounded Daily, Weekly, and Monthly Ops streaks that advance once per period and surface in the catalog.
- **10.533** Show finite course counts in every launch-picker category, including Recent and Favorites.
- **10.532** Bound local storage for rotating Ops records while preserving authored-course history and ghosts.
- **10.531** Lazy-load the opt-in debug overlay so normal players do not pay its inspector code in the initial entry bundle.
- **10.530** Harden Monthly Ops against malformed finite timestamps so replay keys and period identities stay valid.
- **10.529** Add deterministic Monthly Ops with UTC-month replay links and isolated period records.
- **10.528** Mark pinned courses directly in the catalog cards so Favorites remain visible in every filter.
- **10.527** Make Favorites keyboard-discoverable with an `F` shortcut and explicit empty-filter states.
- **10.526** Add bounded Favorites storage and a selected-course pin action to both launch pickers.
- **10.525** Persist a bounded Recent course filter across launch sessions so repeat sorties stay one click away.
- **10.524** Add stable Ops, Routes, Contracts, and Explore filters to the course picker as the catalog grows.
- **10.523** Add deterministic Weekly Ops with ISO-week replay links and isolated score, history, contract, and ghost identities.
- **10.522** Keep filtered course-picker keyboard navigation bounded to the visible catalog, so Home/End and grid movement remain usable as the challenge library grows.
- **10.521** Preserve the exact Daily Ops UTC day in the sortie debrief, so results, crash reports, and accessibility labels identify the replayable challenge that was actually flown.
- **10.520** Preserve the Daily Ops UTC day in replay links so copied challenges retain their route family and weather after midnight.
- **10.519** Add a deterministic Daily Ops challenge that rotates route family, seed, and weather at UTC midnight while keeping replay and score records isolated per day.
- **10.518** Cancel stale terrain worker jobs during world clears so reseeds restore near-field streaming immediately instead of waiting behind discarded geometry.
- **10.517** Make replay and custom-seed launch feedback explicit when a requested world falls back and needs another rebuild attempt.
- **10.516** Add Shoreline Run, a deterministic fog-lined coastal challenge using the existing bounded route, scoring, replay, and contract systems.
- **10.515** Reconcile terrain worker retirements across rapid quality changes so recovered graphics settings cannot strand the streaming pool below its target concurrency.
- **10.514** Surface transactional world-reseed fallbacks in the launch banner and keep replay seed input available for another rebuild attempt.
- **10.513** Correct the return-leg glide-slope sign so aircraft above the runway receive a high-glide cue and aircraft below it receive a low-glide cue.
- **10.512** Freeze HUD banner deadlines through pause and results, preserving the intended remaining feedback time without adding render-loop work.
- **10.511** Freeze mission beacon and gate-flash presentation while paused or in results, preventing wall-clock feedback from skipping ahead off-screen.
- **10.510** Rank traffic proximity alerts by bounded 3D separation, preventing high-above contacts from masking closer level traffic while keeping horizontal HUD distances readable.
- **10.509** Surface the existing above/below/level traffic cue in compact radar text and accessibility labels while keeping settlement and gate copy unchanged.
- **10.508** Keep close traffic contacts on radar during the visual silhouette fade, so proximity warnings always have a corresponding navigational cue.
- **10.507** Add a pooled ditching splash and distinct water-impact audio, reusing the existing wake batch so water failures read differently without adding a particle system.
- **10.506** Keep rising-ridge warnings active during shallow climbs, suppressing them only when the projected flight path actually clears the terrain margin.
- **10.505** Add bounded obstacle lookahead to the flight warning path, giving hangars, towers, cities, and villages a distinct early HUD/audio cue before the padded aircraft envelope reaches them.
- **10.504** Add bounded terrain lookahead to the PULL UP warning, catching rising ridges along the flight path before current AGL becomes critical.
- **10.503** Reject deeply penetrated aircraft poses as grounded, keeping streamed-terrain contact recovery from hiding intersections.
- **10.502** Make aircraft grounded-state caches observe streamed terrain and sampler replacement revisions, preventing stale contact decisions after reseeds or LOD surface swaps.
- **10.501** Route radio-altitude reads through the aircraft's fixed-step contact cache, removing duplicate terrain sampling from clearance HUD and landing-state updates.
- **10.500** Reuse the fixed-step contact cache for airborne automatic-gear decisions, removing a duplicate terrain height query without changing the safety envelope.
- **10.499** Expand settlement collision sweeps with the same padded aircraft body envelope used by airfield probes, including rotated buildings, roofs, and vertical clearance.
- **10.498** Reuse the fixed-step ground cache for post-step grounded-state checks, removing a duplicate terrain height query and hardening empty-slot sentinels so the world origin can never read as an uninitialized zero.
- **10.497** Reuse frame-scoped ground probes in the fixed-step flight contact sweep, reducing duplicate terrain height and normal sampling without retaining values across streamed terrain changes.
- **10.496** Reuse one climate record across each regional settlement-road candidate pass, reducing worker-side planning garbage while preserving deterministic terrain-following road selection.
- **10.493** Route corridor and summary probes now use the scalar resolved surface sampler, retaining water-level correctness while avoiding climate-object work during launch and retry setup.
- **10.492** Reuse exact external-camera ground probes within a frame through a bounded caller-owned cache, reducing duplicate terrain work without allowing streamed sampler changes to leak stale heights.
- **10.491** Validate a bounded wing-width corridor between route gates so generated courses clear terrain across the flight path, not only at the centreline.
- **10.490** Add a persisted reduced-motion setting that quiets camera, weather, radar, sky, and impact animation without changing flight behavior.
- **10.489** Persist the best river, lake, and sea survey per course so exploration progress carries into the picker and debrief.
- **10.488** Track distinct river, lake, and sea discoveries in the live HUD and sortie debrief with one-time discovery cues.
- **10.487** Keep the audio runtime in its own cacheable build chunk, trimming the initial app entry without changing gameplay behavior.
- **10.486** Give stall and unsafe-gear warnings distinct restrained edge cues while preserving the existing warning hysteresis and bounded audio path.
- **10.485** Surface pilot rank, legend mastery, commendations, and the next career goal on the title screen, reusing existing progression records without adding runtime or render-loop work.
- **10.484** Keep the current biome or water body visible as a bounded live HUD region label, reusing the existing terrain survey cadence without extra terrain sampling or scene work.
- **10.483** Give streamed cities and villages deterministic biome-aware names, carrying them through radar locks and discovery banners without adding scene or render-loop work.
- **10.482** Freeze analytic sky drift, twinkle, and aurora motion under reduced-motion preferences, keeping accessibility behavior consistent without extra render work.
- **10.481** Add Aurora Run, a clear midnight course that showcases the low-cost deterministic aurora layer without changing streaming or route budgets.
- **10.480** Add a restrained deterministic aurora layer to clear night skies, reusing the existing dome draw so exploration gains regional atmosphere without extra geometry or render passes.
- **10.479** Fail closed for malformed hydrology catchment and bounds queries, preventing invalid coordinates from creating unbounded region scans.
- **10.478** Keep malformed hydrology coordinates and ground samples finite, preventing invalid catchment keys from poisoning terrain water and shoreline queries.
- **10.477** Give Monsoon Run a dedicated wetland route profile and let swamp provinces select between standard channels and wider monsoon floodways without adding scene budget.
- **10.476** Add Monsoon Run, a deterministic heavy-rain wetland route that reuses the bounded contract catalog for another replayable terrain challenge.
- **10.475** Add a catalog-wide course identity regression so future authored routes cannot share score, history, or ghost records by accident.
- **10.474** Remove avoidable render-loop garbage from settlement cell tracking and terrain worker pressure sampling, preserving streaming behavior while reducing frame-time noise.
- **10.473** Isolate Clean Circuit's score, history, and ghost identity from the Desert Dash key it previously shared.
- **10.472** Ease external camera occlusion recovery after ridges and buildings clear, preventing sampled sightlines from visibly snapping in and out.
- **10.471** Keep analytic sky cloud inputs and dome transforms finite when weather or camera anchors are malformed.
- **10.470** Keep pooled rain and snow particles finite when weather timing, wind, or follow anchors are malformed.
- **10.469** Keep malformed landing and crash impact vectors from writing non-finite scene transforms or pooled particle motion.
- **10.468** Keep malformed landing and crash-effect timing from poisoning pooled particle lifetimes or motion.
- **10.467** Keep malformed world-frame timing and aircraft coordinates from leaking into terrain, settlements, traffic, atmosphere, or runway presentation.
- **10.466** Keep malformed atmosphere deltas and anchor coordinates from poisoning time-of-day, cloud motion, or weather rendering state.
- **10.465** Ignore malformed weather update deltas so `NaN` or infinite frame timing cannot poison seeded front transitions.
- **10.464** Gate distant and Low-quality water detail texture samples behind the existing adaptive detail budget, reducing GPU work without changing water geometry or levels.
- **10.463** Make regional seas more compact, preserving real water levels while reducing ocean-sized interruptions between land provinces.
- **10.462** Give Fjord Run its own deterministic steep-shoulder route profile instead of aliasing the generic coastal line.
- **10.461** Correct the default keyboard yaw mapping to conventional A-left / D-right while preserving the explicit remappable reverse option.
- **10.460** Add a deterministic 30-seed startup regression corpus, protecting the playable-pad fallback search from future terrain changes.
- **10.459** Keep the results-to-title seed loader on the canonical fractional seed instead of truncating random worlds back to a different terrain hash.
- **10.458** Preserve the six decimal places used by the terrain hash in HUD, replay links, clipboard actions, and custom seed input so random worlds can actually be revisited exactly.
- **10.457** Add a one-click results action that sends the active world seed back to the title screen for immediate exact-world exploration.
- **10.456** Fix custom and replay seed launches so the first Play action rebuilds the random world from the pending seed instead of reusing the previous terrain.
- **10.455** Add a dedicated results action for copying the raw world seed, making procedural discoveries easy to load again without parsing a replay URL.
- **10.454** Keep the active procedural seed visible in the results debrief, so completed and crashed random worlds remain identifiable after the live HUD closes.
- **10.453** Keep fractional procedural seeds visible in the HUD by matching the existing finite truncation used by replay links.
- **10.452** Surface the active procedural world seed in the secondary HUD, keeping custom and replay worlds identifiable during flight without adding per-frame allocation.
- **10.451** Clear consumed custom seeds from the launch controls, keeping the visible pending-seed state aligned with the world that the next Play action will actually create.
- **10.450** Add safe custom-seed launch input, letting pilots revisit exact procedural worlds from the title screen while preserving authored course selection and replay-link behavior.
- **10.449** Keep graphics preset changes synchronized with the live adaptive detail budget, preventing a temporary full-cost shader burst when switching quality under load.
- **10.448** Couple adaptive resolution to cloud and precipitation budgets, reducing atmospheric draw and particle pressure alongside terrain and water detail under sustained GPU load.
- **10.446** Add an accessible course-catalog filter to the title and pause pickers, keeping the growing route library searchable and the visible card list bounded.
- **10.445** Couple adaptive pixel resolution to terrain-weather and water shader detail, shedding GPU work under sustained load while preserving geometry, visibility, and flight behavior.
- Dampen storm buffet while landing gear is down, and cue BUFFET on the live weather HUD when the gated drive is meaningful.
- **10.444** Keep Front Chaser weather transitions automatic while locking manual cycling, preserving deterministic contract replay without extra render-loop state.
- **10.443** Add Front Chaser Run with a deterministic rain-to-storm weather transition, exposing the weather-front contract without adding render-loop or scene state.
- **10.442** Add Thermal Control Run, a deterministic clear alpine route that exposes the cool-engine cruise contract without adding scene or render-loop work.
- **10.441** Add Brake Check Run, a deterministic clear sweep that exposes the speed-brake contract without adding scene or render-loop work.
- **10.440** Add Water Run, a deterministic rainy river route that exposes the sustained water-flight contract without adding scene or render-loop work.
- **10.439** Add Level Flight Run, a deterministic clear sweep that exposes the stable-altitude contract without adding scene or render-loop work.
- **10.438** Add Clean Circuit Run, a deterministic clear desert sweep that exposes the no-miss gate contract without adding scene or render-loop work.
- **10.437** Add Deadstick Run, a deterministic clear desert sweep that exposes the fuel-out glide contract without adding scene or render-loop work.
- **10.436** Add G-control Run, a deterministic clear slalom that exposes the bounded high-G handling contract without adding scene or render-loop work.
- **10.435** Add Burn Run, a deterministic clear sweep that exposes the sustained afterburner contract without adding scene or render-loop work.
- **10.434** Add Mach Run, a deterministic clear sweep that exposes the sustained supersonic contract without adding scene or render-loop work.
- **10.433** Add Crosswind Run, a deterministic storm-locked approach that exposes the runway-relative crosswind contract without adding scene or render-loop work.
- **10.432** Add Storm Contract, a deterministic storm route that exposes the bounded precipitation contract without adding scene or render-loop work.
- **10.431** Add Energy Run, a deterministic clear sweep that exposes the bounded efficient-cruise contract without adding scene or render-loop work.
- **10.430** Add Fuel Saver, a deterministic clear sweep that exposes the bounded reserve-fuel landing contract without adding scene or render-loop work.
- **10.429** Add Terrain Hugger, a deterministic clear canyon route that exposes the bounded radio-altitude contract without adding scene or render-loop work.
- **10.428** Add Speed Run, a deterministic clear high-speed sweep that exposes the bounded fast-landing contract without adding scene or render-loop work.
- **10.427** Add Skyline Run, a deterministic clear alpine climb that exposes the bounded high-altitude contract without adding scene or render-loop work.
- **10.426** Add Scout Run, a deterministic clear sweep that exposes the bounded multi-settlement discovery contract without adding scene or render-loop work.
- **10.425** Add Biome Tour, a deterministic clear sweep that exposes the bounded four-biome exploration contract without adding scene or render-loop work.
- **10.424** Add Airshow Run, a deterministic clear slalom that exposes the bounded barrel-roll stunt contract without adding scene or render-loop work.
- **10.423** Add Settlement Tour, a deterministic clear route that exposes the bounded city-and-village tour contract without adding scene or render-loop work.
- **10.422** Add Range Run, a deterministic clear long sweep that exposes the bounded sustained-distance contract without adding scene or render-loop work.
- **10.421** Add Gust Rider, a deterministic storm route that exposes the bounded strong-wind contract without adding scene or render-loop work.
- **10.420** Add Dry Run, a deterministic clear high-speed sweep that exposes the bounded no-afterburner energy contract without adding scene or render-loop work.
- **10.419** Add Butter Landing, a deterministic clear pattern course that exposes the bounded smooth-touchdown contract without adding scene or render-loop work.
- **10.418** Add Precision Chain, a deterministic clear slalom course that exposes the bounded three-gate quality contract without adding scene or render-loop work.
- **10.417** Add Radar Run, a deterministic clear open route that exposes the bounded locked-settlement radar contract without adding scene or render-loop work.
- **10.416** Add Night Flight, a deterministic foggy midnight route that exposes the bounded after-dark contract without adding scene or render-loop work.
- **10.415** Add Combo Run, a deterministic clear slalom course that exposes the bounded gate-and-stunt combo contract without adding scene or render-loop work.
- **10.414** Add Precision Landing, a deterministic clear base-to-final pattern that exposes the centered-touchdown contract without adding scene or render-loop work.
- **10.413** Add Traffic Dodge, a deterministic clear open sweep that exposes the bounded vertical-separation traffic contract without expanding the fixed traffic pool.
- **10.412** Add Ridge Trial, a deterministic clear high-relief low pass that exposes the bounded ridge-altitude contract without adding scene or render-loop work.
- **10.411** Add Water Skim, a deterministic clear coastal low-pass course that exposes the bounded water-skimming contract and existing wake feedback.
- **10.410** Add High Dive, a deterministic clear alpine course that exposes the high-altitude climb-and-recovery contract as a replayable commitment challenge.
- **10.409** Add Thermal Surf, a deterministic clear-sky lift course that exposes the existing sustained-thermal contract as a replayable altitude skill challenge.
- **10.408** Add Waterway Tour, a deterministic rainy river course that exposes the existing multi-waterway contract and makes river, lake, and sea exploration replayable.
- **10.407** Add one-shot partial progress cues for Traffic Watch and Traffic Dodge, making the curated traffic objective readable without repeating duplicate-contact or completion banners.
- **10.406** Add Traffic Run, a deterministic high-speed sweep that opts into the expanded contract catalog and turns pooled traffic contacts into a repeatable objective.
- **10.405** Keep the closest traffic alert visible in a cached HUD row after the transient warning fades, reusing the pooled traffic query with bounded text and no new scene work.
- **10.404** Add one-shot partial progress cues for settlement and waterway tour contracts, suppressing duplicate discoveries and final-completion noise.
- **10.403** Add one-shot worsening return-fuel warnings for tight and low runway-return reserves, reusing the bounded HUD estimate without adding simulation or render-loop allocations.
- **10.402** Add conservative HOME OK/TIGHT/LOW fuel-return guidance for runway returns and engine-out glides, with bounded estimates and no simulation or worker overhead.
- **10.401** Keep a bounded missed-gate counter visible in the live HUD and route-progress accessibility text until reset, so a transient miss banner does not erase route feedback.
- **10.400** Cache persistent route-risk copy across frames and remove array churn from its formatter, keeping slope guidance free of avoidable render-loop allocations.
- **10.399** Keep each route's steepest slope visible in the persistent live risk row after the launch briefing fades, with finite clamping and no render-loop allocations.
- **10.398** Surface the generated route briefing on launch and retry, with bounded wrapping so clearance, turn, slope, and climb guidance is actually readable before takeoff.
- **10.397** Add a cached steepest route-slope callout and include it in difficulty classification so preflight guidance exposes climb/descent pressure without per-frame work.
- **10.396** Preserve bounded gate-miss counts through the run result so route debriefs explain missed crossings without changing clean-flight presentation.
- **10.395** Carry collision failure reasons into the crash results card so actionable diagnoses survive after the live impact banner fades.
- **10.394** Surface finite collision failure labels such as SINK RATE, SLOPE, GEAR UP, and OBSTACLE in crash feedback while reusing the existing contact query and impact snapshot.
- **10.393** Preview authored crosswind side and CRAB correction in the course picker and post-run condition summary, keeping the landing challenge readable before and after flight.
- **10.392** Make bounded world-generation startup failures recoverable from the title screen with a Retry action, while keeping renderer/GPU failures correctly disabled.
- **10.391** Add a cached CRAB L/R return cue derived from runway-relative crosswind, making the landing correction explicit without adding scene or render-loop work.
- **10.390** Add Crosswind Approach, a storm-locked pattern course with a deterministic runway-relative wind side so the landing pressure is repeatable instead of seed luck.
- **10.389** Add Pattern Approach, a clear-weather base-to-final course that turns the existing landing scorer into a short repeatable challenge with a final gate aligned back toward the runway.
- **10.388** Align Thermal Run gates with the same deterministic lift pockets sampled by the flight model, extending the bounded thermal envelope above tall relief so the authored altitude route remains playable without scene or worker growth.
- **10.387** Add a cached accessible LIFT HUD row for active thermal pockets, keeping altitude-route feedback readable after the transient entry banner without adding scene work.
- **10.386** Lock Thermal Run to clear skies so its altitude route consistently exercises the existing lift system instead of inheriting random storm or night conditions.
- **10.385** Add a deterministic Thermal Run course with a repeatable spiral climb that gives the existing lift and altitude systems a dedicated replay route.
- **10.384** Surface the real afterburner lock reason, so fuel-out state is shared by engine warnings, HUD, and the live engine contract instead of being hard-coded as ready.
- **10.383** Gate route-trace visibility by live external flight, keeping cockpit, pause, results, and crash presentation uncluttered.
- **10.382** Add one bounded route-trace draw connecting authored gates, improving external-camera guidance without expanding the scene footprint per route.
- **10.381** Expand the preflight route briefing with minimum clearance, maximum turn, and planned climb envelope callouts.
- **10.380** Make un-authored sorties choose deterministic route families from the generated airfield biome while preserving explicit curated-course profiles.
- **10.379** Add a deterministic Badlands Run course with shelf-to-shelf red-rock navigation and a new replayable route profile.
- **10.378** Stabilize flight-warning transitions with immediate escalation and bounded release hysteresis, and clear the G-load veil whenever pause or results hides live telemetry.
- **10.376** Reuse caller-owned climate and pad snapshots for rendered-surface probes and terrain/settlement worker dispatches, reducing streamed-flight garbage without changing contact or generation results.
- **10.375** Give Low quality a shorter regional-road draw radius, reducing distant connector, bridge, and marking work while preserving settlement silhouettes and destinations.
- **10.374** Make terrain and settlement streaming reuse the last valid focus when malformed coordinates arrive, preventing `NaN` or infinity from poisoning fade, visibility, and queue math.
- **10.373** Make world render-quality application idempotent, avoiding redundant terrain, atmosphere, traffic, and settlement budget writes when a preset is unchanged.
- **10.372** Recheck terrain LOD after a half-cell of movement, promoting and demoting existing tiles before a full stream-cell crossing while preserving bounded streaming work.
- **10.371** Tie settlement secondary-detail visibility to render quality, trimming Low draw distance while preserving landmark silhouettes, buildings, and radar destinations.
- **10.370** Prefer the finest overlapping terrain tile during LOD transitions, keeping contact queries on the new surface while old coarse coverage fades out.
- **10.369** Make rendered/contact sampling span-aware for coarse terrain tiles, so far LOD surfaces resolve the correct cell and height instead of falling back or compressing a multi-cell tile into one cell.
- **10.368** Give terrain attachment a quality-aware main-thread budget, reducing Low upload bursts while preserving bounded worker streaming and allowing High to catch up faster.
- **10.367** Route render-quality changes through one world-owned update path, removing duplicate traffic, atmosphere and shader-budget writes during preset switches.
- **10.366** Align the external camera far plane with the active terrain quality envelope, reducing Low frustum and depth work while preserving the full High-quality horizon.
- **10.365** Make `World` apply the complete Low/Balanced/High quality envelope during construction as well as live switches, keeping terrain, atmosphere, traffic, and shader budgets consistent for direct runtime use.
- **10.364** Add quality-aware terrain weather shading so Low skips moving cloud-shadow and wind-exposure detail while preserving biome color, elevation shading, and streamed geometry.
- **10.363** Add quality-aware water shading so Low reduces high-frequency foam, flow, and ripple work through a shared live uniform while preserving water levels and broad surface color.
- **10.362** Add the deterministic Archipelago Run course, a foggy island-hop route that expands water-focused replay content without changing bounded terrain or traffic budgets.
- **10.361** Make Low render quality trim secondary settlement lights, waterfront props, and road markings while preserving buildings, roads, and landmarks; apply the budget live when quality changes.
- **10.360** Add a read-only GitHub Actions gate for release metadata, TypeScript, the full test suite, and the production build on pushes and pull requests.
- **10.359** Harden version validation so the internal roadmap chunk stays synchronized across runtime metadata, the README, and the changelog.
- Keep terrain quality changes under the device's hardware worker cap, so switching to High on a small-core machine cannot create an unsafe six-worker burst.
- Add the curated Swamp Run course, a deterministic rainy low-level weave through wetlands and winding channels while reusing terrain-aware clearance, scoring, and retry systems.
- Make terrain worker concurrency follow the active Low/Balanced/High preset, retiring busy workers only after their current job completes so quality changes reduce CPU pressure without dropping streamed terrain results.
- Add the curated Tundra Run course, a deterministic low-level snow route over frozen lakes and rolling ground while reusing terrain-aware clearance, scoring, and retry systems.
- Add the curated Savanna Run course, a deterministic low-level sweep across open grassland and acacia terrain while reusing terrain-aware clearance, scoring, and retry systems.
- Expand swept airfield collision queries by a bounded aircraft envelope so wings, nose, and tail cannot clip hangars, towers, or shacks, while camera occlusion continues to use the authored building edges.
- Add the curated Saltflat Run course, a deterministic long high-speed route that gives the salt-flat biome a distinct replayable challenge without expanding runtime budgets.
- Add the curated Mesa Run course, a deterministic wide tableland route that showcases red-rock shelves while reusing terrain-aware clearance, scoring, and retry systems.
- Reuse a caller-owned airfield pad snapshot during collision probes, removing a per-check allocation from endpoint and swept obstacle tests without changing the collision envelope.
- Add persisted boost, speed-brake, and landing-gear keyboard bindings with duplicate-safe repair, browser-key suppression, and live controls labels while leaving axis preferences and gamepad/touch input unchanged.
- Replace per-probe settlement obstacle bucket strings, callbacks, and yaw trig with cached numeric spatial columns and indexed building extents, keeping high-speed collision sweeps allocation-light without changing collision envelopes.
- Reuse a caller-owned climate record for settlement waterfront and bridge-pier probes, removing repeated biome-weight allocations during landmark attachment without changing dock or road geometry.
- Reuse a tiny bounded set of caller-owned climate records across settlement candidate, survey, road, and lot probes, removing repeated biome-weight allocations from landmark planning without changing deterministic placement.
- Add the deterministic Rainforest Run course, a low winding route with forced rain that gives humid lowland terrain its own repeatable challenge while reusing the bounded route, clearance, scoring, and retry systems.
- Route fallback collision sampling through caller-owned scalar land/water records, avoiding climate-object allocation while preserving resolved water levels and airfield grading.
- Make optional GLB hydration dispose a still-owned loaded subtree when normalization or replacement fails, preventing rejected external aircraft assets from leaking GPU resources.
- Add the deterministic Glacier Run course, a snowbound alpine pass with an altitude challenge and forced snow conditions that reuse the bounded route, clearance, scoring, and retry systems.
- Add a scalar hydrology-aware terrain surface probe for fallback contact and AGL queries, preserving water levels and airfield grading while avoiding per-query climate-object allocations.
- Add the deterministic Timberline Run course, a fast rolling forest-and-hills route that reuses the validated terrain-clearance and scored retry path without expanding runtime budgets.
- Reuse bounded caller-owned climate buffers while building terrain tiles, removing nested per-vertex geography allocations and reducing garbage-collection pressure during streamed terrain rebuilds without changing deterministic height, biome, or water output.
- Harden the pooled sonic-boom effect against late quality, reduced-motion, and reset callbacks, and detach its root during disposal.
- Make snow-field teardown idempotent and detach the pooled particle root, so late weather updates cannot write into disposed precipitation buffers.
- Make traffic teardown idempotent and detach its pooled scene root, so world resets and late stream callbacks cannot update or reuse disposed traffic resources.
- Split the large course/career modules into a cacheable application chunk, reducing the initial entry bundle without changing runtime behavior or adding per-frame work.
- Keep shared settlement geometry alive during streamed unloads, preventing an anchor beacon or instanced prop family from invalidating landmarks that remain visible after settlement churn.
- Reuse shared opaque terrain and water materials after streamed tiles finish fading, rehydrating private fade materials only for transitions and retirement to reduce resident GPU state without changing terrain geometry or stream budgets.
- Clear keyboard, gamepad, and touch state whenever the runtime leaves live flight, preventing held controls from leaking through pause, results, focus loss, or title transitions into the next sortie.
- Harden touch flight controls with per-button pointer capture and lost-capture cleanup, keeping multi-touch steering, throttle, and boost responsive without adding render-loop work.
- Add the curated Fjord Run course, a deterministic foggy coastal route that reuses the validated coast profile and existing weather/contract preview path without adding unbounded scene work.
- Sweep bounded aircraft motion segments against loaded obstacles, preventing high-speed passes from tunneling through airfield buildings or streamed settlements while keeping endpoint checks and the existing obstacle budget intact.
- Throttle protected settlement-anchor retries behind stream, budget, and movement changes, avoiding repeated plan rebuilds and queue filtering every render frame while keeping guaranteed city and village recovery responsive.
- Preview each seeded sortie contract and its bounded instruction in the course picker, making the repeat objective clear before launch without adding render-loop work.
- Add the curated Alpine Pass course, a deterministic high-altitude mountain route that also joins random profile rotation without adding scene systems or unbounded route work.
- Carry authored weather and night conditions into the results and crash debrief, keeping Storm Run and Night Ops context readable after the route ends without adding runtime or storage work.
- Show the human course name on results and crash debriefs instead of the internal seed/profile storage key, keeping authored retries readable without changing saved-score identity.
- Freeze authored Storm Run fronts and Night Ops midnight timing for the whole attempt, preventing long flights from drifting into a different challenge while random worlds retain their normal day/night and weather progression.
- Keep authored Storm Run and Night Ops weather deterministic by blocking manual weather cycling for those courses while leaving random worlds dynamic.
- Surface authored course conditions in the launch picker, including forced weather and night timing, and include that context in accessible course names.
- Add the curated Night Ops course: a deterministic low-level fog route with an authored midnight sky, replay-safe weather/time overrides, and precision gates.
- Add the curated Storm Run course: a deterministic low-visibility thunderstorm route with forced weather, crosswind zigzags, and replay-safe seed/profile identity.
- Release held touch flight actions immediately when the window blurs or the tab becomes hidden, preventing latched throttle, boost, or steering after focus changes.
- Add a persisted Minimal HUD toggle that keeps the compact cockpit default while allowing pilots to reveal or hide optional telemetry without changing flight-critical cues.
- Add the curated Desert Dash course: a deterministic, long low-level route across dry basins, included in random profile rotation with terrain-aware clearance checks.
- Add persisted Engine, Environment, and Effects audio mix sliders beside the master volume, reusing the existing Web Audio branches without adding nodes or per-frame graph work.
- Add persisted Subtle/Standard/Wide speed-framing levels for external chase and orbit cameras, scaling only high-speed pullback, FOV, and look lead.
- Add a persisted Camera Effects toggle that disables shake, boost sway, storm buffet, and external banking while retaining normal zoom, FOV, and camera controls.
- Add a persisted external-camera auto-return toggle so pilots can keep a hand-positioned chase or orbit view instead of easing back after idle.
- Add a persisted Low/Normal/High external camera look setting for middle-mouse panning, with finite-safe bounds and no cockpit or render-loop overhead.
- Include the volcanic route in random profile selection so ordinary sorties can discover its high-altitude spiral without selecting the curated course.
- Add the curated Volcanic Run course: a deterministic terrain-aware spiral climb with a distinct altitude challenge and a reusable seed for repeatable practice.
- Make the Low graphics preset stream a smaller terrain envelope and move its fog edge with the stream, reducing worker and geometry pressure while Balanced and High retain the full horizon.
- Add opt-in debug performance telemetry for render CPU time, draw calls, triangles, and terrain stream pressure so future optimization work is evidence-led without adding release-frame overhead.
- Replace legacy self-mutating ship workflows with read-only GitHub Actions CI that runs the regression suite and production build on pushes and pull requests.
- Normalize optional aircraft GLBs to the documented +Z/+Y metre contract and preserve the 1.4 m gear-contact anchor instead of lifting imported meshes to local Y=0.
- Route the analytic sky through Three's tone-mapping and output-color chunks so the dome matches world exposure and color management.
- Add a bounded night-weather exposure assist for rain, snow, and cloud cover so storm terrain remains readable without washing out clear nights or daytime.
- Add restrained one-shot radar lock and lock-loss chirps beside the existing target banners, reusing the pooled event path without adding audio nodes or per-frame work.
- Fade high-frequency water foam, riffle, and flow detail before the fog edge, and bias the independent surface forward to suppress distant shimmer and shoreline speckle without changing water levels or adding geometry.
- Pull the protected village and city anchor bands closer to the airfield so settlements are discoverable through the existing radar before crossing a full stream cell, without changing organic rarity or the city clearance budget.
- Add a restrained two-pulse traffic proximity cue to the existing rate-limited HUD alert, improving cockpit awareness without changing the pooled audio graph.
- Feed the existing bounded gust telemetry into the pooled wind bed, keeping storm ambience responsive without adding audio nodes or render work.
- Add a subtle first-person cloud mist to the existing canopy veil, reusing one DOM layer with bounded opacity and no new scene or render work.
- Make world reseeding recover the previous streamed terrain, settlements, weather, and mission when replacement fails after the live scene has been cleared.
- Centralize the afterburner throttle gate so fuel burn and resolved engine output cannot disagree at malformed or boundary throttle values.
- Gently muffle the existing wind, precipitation, and high-frequency engine bed inside clouds using bounded AudioParam targets, with no new audio nodes or render work.
- Add smoothed cloud-edge, entry, and break cues so visibility changes are readable without per-frame HUD churn or extra scene work.
- Buffet the camera and airframe through meaningful rain, snow, or strong gusts using existing weather telemetry, with no new meshes, particles, or draws.
- Quiet that storm buffet under reduced-motion preferences and on pause, title, and results; keep Low graphics cheaper, and let cockpit read it a touch harder than chase.
- Lock precip and gust thresholds with focused unit tests so the gating math stays honest.

- Open the stick throws and dump the boards so chase cam reads mil-turn authority and B-held brake.
- Retune wingtip vapor for mil-cruise turns: quiet in straight flight, readable when the jet is pulling.
- Bleed mil cruise faster with the speed brake while keeping final approach flyable.
- Light the VSI during the FLARE cue so the last sink window is obvious on the HUD.
- Overhaul the procedural F-35 with a refined continuous fuselage, teardrop gold canopy, external cockpit detail, deep intakes, separate rudders, and restrained skin seams; batch static trim while preserving animated gear, nozzle, lights, and control surfaces.
- Give instanced clouds soft optical edges, shaded undersides, sunlit rims, full-size opacity fades, and gradual visibility loss inside formations. Graphics budgets now reduce puff counts without cutting sphere geometry.
- Replace aircraft-locked rain sprites with pooled wind-driven world-space streaks. Fade rain, snow, haze, and overhead cloud cover above their source decks, and darken the distant cloud layer at night.

- Raise military cruise and throttle response, and leave the cockpit as a clear view with no canopy frame or instruments.
- Remove engine heat, and the afterburner lock, and stop the center-screen callouts.
- Keep a guaranteed city off the airfield so its footprint does not cover the runway.

## v0.11.0 - 2026-09-20

### Ship

- Establish a single v0.11.0 release identity across package metadata, runtime title UI, and build validation while keeping roadmap chunks internal.
- Add a deterministic STORM RUN contract that rewards bounded airborne time in meaningful rain or snow without adding scene work.
- Add a compact six-marker radar scope with bounded contact projection and distinct gate, settlement, and traffic colors while preserving the accessible text readout.
- Add signed traffic altitude separation to the pooled radar path, giving proximity alerts and markers bounded `ABOVE`, `BELOW`, and `LEVEL` cues without collision simulation.
- Add a pooled reduced-motion-safe supersonic shockwave ring to the existing Mach-crossing cue without per-crossing scene allocations.
- Add a deterministic `TRAFFIC WATCH` contract for three distinct nearby traffic passes, reusing pooled proximity identities without collision simulation or fixed-step growth.
- Add one pooled instanced contrail batch behind distant traffic, disabled on Low and capped by the existing quality preset.
- Add one pooled three-strip water wake for airborne low passes over rendered water, reusing existing telemetry without particle growth.
- Upload the pooled water-wake instance transforms during setup so the first visible skim frame is reliable.
- Add a fixed pooled external airflow-streak batch that scales with airspeed and afterburner, with Low, cockpit, and reduced-motion gates that avoid scene growth.
- Add fixed pooled anti-collision beacons to distant traffic, with deterministic blinking and Low-quality suppression inside the existing six-jet budget.
- Add one pooled external Mach-cone silhouette above the supersonic threshold, with Low, cockpit, ground, and reduced-motion gates that avoid scene growth.
- Add one pooled three-strip ground wake for fast airborne land passes, reusing cached clearance and water classification without particle growth.
- Add a deterministic `TRAFFIC DODGE` contract for three distinct traffic passes with at least 120 m of vertical separation, reusing fixed alert identity storage without scene growth.
- Make the pooled ground wake weather-aware, shifting its shared material between clear, rain, and snow tints without rebuilding geometry or adding particles.
- Make the pooled water wake weather-aware, shifting its shared foam material across clear, rain, and snow fronts without rebuilding geometry or adding particles.
- Add sparse deterministic thermal pockets with a capped airborne updraft impulse, daylight and precipitation damping, and one-shot entry feedback without scene growth.
- Add a deterministic `THERMAL SURF` contract that rewards ten seconds inside bounded updraft pockets through the existing fixed-step task path without adding scene or storage state.
- Validate generated mission corridors with adaptive terrain probes so straight legs stay above the route clearance target between gates without adding runtime scene work.
- Add a deterministic PRECISION APPROACH contract that rewards a centered, aligned touchdown through existing finite-safe landing telemetry.
- Share one finite-safe heading fallback across the HUD, return guidance, and chase camera so near-vertical aerobatics do not flip navigation by 180 degrees.
- Stop external camera framing before loaded settlement and airfield colliders, using the existing bounded occlusion probes without adding render-loop allocations.
- Add a persisted keyboard yaw direction preference with safe storage repair while leaving gamepad and touch controls unchanged.
- Add a bounded best-run ghost path for repeatable courses, using fixed buffers and one local-storage write only when a sortie sets a new best.
- Enable strict nullability and unchecked-index checking in the production TypeScript build, fixing the hydrology flow accumulation boundary.
- Add the repeatable Coastal Run course, a lower sweeping route that reuses the validated terrain corridor planner.
- Add a cached GHOST pace row that compares live external runs with the saved best trace without adding simulation or storage work.
- Add a persisted keyboard roll direction preference while leaving gamepad and touch roll conventions unchanged.
- Add a persisted keyboard pitch direction preference while leaving gamepad and touch pitch conventions unchanged.
- Harden release validation across package metadata, the lockfile, runtime title fallback, README, and the first changelog heading so version drift fails the build.
- Add a deterministic WATER RUN contract that rewards bounded airborne time over the rendered river, lake, or sea surface without adding terrain queries or scene work.
- Add a wide, horizon-stable ORBIT camera mode to the existing C cycle, preserving the last external framing when returning from cockpit view.
- Add a deterministic BRAKE CHECK contract that rewards bounded high-speed speed-brake use without adding scene work or unbounded state.
- Add a deterministic THERMAL CONTROL contract that rewards bounded cool-engine cruise time without changing the flight model or adding scene work.
- Harden persisted gate split traces with a small size cap and monotonic finite validation so malformed local records cannot distort pace guidance or grow memory use.
- Synchronize the runtime roadmap pointer with the internal playbook so stale or malformed chunk IDs fail the version check before release.
- Keep workerless terrain streaming responsive by reducing only far fog-hidden fallback meshes while preserving full near-field and worker-backed detail.
- Add a bounded gear-down FLARE cue for the final landing window, making sink-rate timing readable without scene growth or new audio nodes.
- Add a bounded GO AROUND cue for unstable low approaches, preserving predictive terrain-closure priority and the existing audio budget.
- Add a deterministic CROSSWIND contract that rewards bounded airborne time through meaningful runway-relative wind without adding scene work.
- Add a deterministic G CONTROL contract that rewards bounded high-speed flight inside the existing smoothed load envelope without changing physics.
- Add a deterministic DEADSTICK contract that requires airborne fuel exhaustion before the scored landing, reusing existing glide guidance.
- Add the curated RIVER RUN course with a low meandering route through inland water country while preserving fixed gates and adaptive clearance checks.
- Add a deterministic FRONT CHASER contract that rewards bounded airborne time during an existing weather transition without adding scene work.
- Keep radar focused on the best bounded contact set by tier and distance, preventing streamed settlement order from hiding nearby targets.
- Reuse caller-owned scalar hydrology storage during geography sampling, removing one temporary object per terrain vertex without changing water or biome output.
- Add a deterministic BURN RUN contract that rewards bounded high-speed airborne afterburner time through existing engine-state telemetry without adding scene work.
- Reuse caller-owned scalar landform storage during geography sampling, removing another temporary object per terrain vertex without changing terrain output.
- Reuse the volcanic landmark scratch record during landform sampling, removing another terrain hot-path allocation while preserving deterministic cone and caldera relief.
- Share the identical summit FBM evaluation between uplift signals, reducing terrain CPU work without changing generated heights or biome transitions.
- Keep the active contract instruction visible in a bounded TASK detail line with matching accessible text, so objectives remain readable after launch feedback fades.
- Add a deterministic MACH RUN contract that rewards bounded airborne time above Mach 1 through existing speed telemetry without adding scene work.
- Add a deterministic CLEAN CIRCUIT contract with explicit permanent miss failure in the live HUD and results while leaving the sortie recoverable.
- Guard zero-gate sorties from receiving the gate-only CLEAN CIRCUIT contract, preventing impossible Free flight tasks without changing contract rotation elsewhere.
- Arm the existing contract-completion cue when a CLEAN CIRCUIT clears its final gate, while keeping missed circuits permanently failed and silent on success.
- Add a deterministic LEVEL FLIGHT contract that rewards a bounded, stable altitude hold through scalar telemetry only, with no scene growth.
- Add a one-shot CLEAN CIRCUIT failure cue through the existing warning and banner path, keeping missed sorties recoverable without adding scene resources.
- Add a deterministic SETTLEMENT TOUR contract that requires one city and one village arrival through existing radar destinations, with two bounded flags and no scene growth.
- Make TERRAIN HUGGER use the already-cached rendered radio altitude, so low-pass progress follows ridges and valleys without adding terrain queries or allocations.
- Keep SETTLEMENT TOUR's two destination tiers visible as cached OPEN or OK status in the TASK row and results without per-frame string work.
- Add a deterministic COMBO RUN contract that rewards building a three-link gate-and-stunt chain through existing combo telemetry without adding scene state.
- Keep COMBO RUN's current chain milestone in the cached TASK detail, updating only on combo events instead of allocating strings every frame.
- Add a deterministic PRECISION CHAIN contract that turns the existing high-quality gate streak into a three-clear objective with recoverable resets and no scene growth.
- Add a deterministic NIGHT FLIGHT contract that rewards a bounded airborne stretch through the existing dusk and night envelope without adding scene work.
- Persist a bounded per-course contract streak so consecutive bonus-contract clears create a replay target without adding render-loop or scene state.
- Keep the current contract chain visible in a cached HUD row, with a bounded accessible label and no render-loop storage work.
- Add a capped contract-chain score payout on top of the normal contract reward, keeping the first clear unchanged and making repeat mastery matter.
- Mark active weather-front blending as SHIFT in the cached weather readout, with an accessible front-shifting label and no scene or audio work.
- Include the existing terrain-validated COASTAL and RIVER route profiles in random sortie rotation, adding variety without new scene geometry or draw calls.
- Keep the active route profile name in the bounded live mission row, making newly randomized coastal and river lines readable after briefing banners fade.
- Double terrain streaming radius from 16.8 km to 33.6 km with larger outer tiles and bounded far-water detail.
- Generate terrain and water geometry in background workers, transfer mesh buffers without copying, and prioritize nearby chunks with bounded render-thread uploads.
- Fade new chunks in over 650 ms and retain old terrain through detail transitions.
- Add a fixed-seed terrain loading and maximum-speed flight benchmark, plus worker lifecycle and streaming regressions.

## 2026-09-18

### Ship


## 2026-09-16

### Ship

- Replace the stuffed native world dropdown with a two-column card picker, keeping course names short and moving mastery stats onto the selected world.
- Invert A/D yaw so A yaws right and D yaws left, matching the live flight stick instead of the previous left/right convention.
- Add a capped Night Ops landing bonus that rewards clean dusk and night touchdowns from the shared atmosphere daylight envelope, shown as NIGHT on the results card.

## 2026-09-12

### Ship

- Make optional aircraft GLB hydration cancellation-safe with request tokens and an owned dispose path, preventing late assets from mutating a torn-down runtime.
- Keep final external camera effects above terrain clearance so touchdown shake and afterburner sway cannot clip the lens through ridges.
- Strengthen the existing cool F-35 panel fill at dusk and night so the aircraft remains readable without extra lights, meshes, or draw calls.
- Coalesce external chase heading extraction and yaw-quaternion setup so camera framing avoids duplicate orientation math each frame.
- Add a cached amber/red airspeed redline cue with accessible overspeed text, keeping the HUD honest when the jet passes its displayed 3000-knot envelope.
- Add an `OVERSPEED` caution once the jet leaves the dry airspeed envelope, sharing the HUD's accessible warning and one-shot cue.
- Drive aircraft beacon, nav-light, and exhaust animation from the shared RAF timestamp with a deterministic fallback, removing per-step wall-clock work.
- Advance chase-camera auto-return from rendered delta time, removing its per-frame wall-clock read while keeping paused framing frozen.
- Drive mission gate pulses and pass flashes from the shared RAF timestamp, removing their per-frame wall-clock reads while preserving route feedback.
- Add a view-aware flight mix that muffles wind, precipitation, and turbine whine in cockpit view while retaining engine presence without new audio nodes.
- Give the existing overspeed caution a distinct soft descending cue so it does not sound like stall or terrain warnings.
- Add a restrained afterburner release cue so boost input has clear on and off feedback without adding persistent audio nodes.
- Coalesce mission navigation bearings by reusing aircraft-relative data in cockpit view and avoiding an external camera matrix refresh.
- Mutate the cached windsock weather state in place so smooth wind fronts do not clone a replacement record every frame.
- Reset world weather-effect caching during reseed so a matching profile still reapplies wet, snow, wind, and settlement lighting to fresh streamed content.
- Share the main RAF timestamp with HUD gear-transition cues so timing remains deterministic without a redundant wall-clock read.
- Replace per-flake snow sine and cosine evaluation with a shared periodic sway table, preserving storm motion while lowering CPU work at the full precipitation budget.
- Coalesce unchanged runway windsock and PAPI poses while invalidating on runway rotation, keeping weather and approach cues responsive without repeated transform math.
- Cache runway windsock nodes after their first weather update, preserving downwind animation while removing repeated scene-tree searches from the world tick.
- Preserve the last camera pose on frozen title, pause, and results frames so external ground-occlusion probes are not repeated while no visual time elapses.
- Avoid redundant rich terrain surface queries during clearly airborne collision checks and stop collision plus aircraft visual work once a crash is latched.
- Skip pooled crash and landing-particle simulation when the frame delta is frozen or invalid, preventing paused effects from consuming CPU or sampling terrain.
- End the pooled crash effect as soon as its particles expire and the readable flash envelope is complete, avoiding empty-tail terrain queries.
- Throttle the directional shadow map to a bounded 20 Hz cadence, forcing immediate refreshes after quality or WebGL context changes while keeping Low shadow-free.
- Gate detailed aircraft contact sweeps behind conservative previous, midpoint, and current terrain clearances so high-altitude flight avoids unnecessary height queries while near-ground contact remains unchanged.
- Make multisample antialiasing quality-aware at renderer creation so Low avoids the extra GPU cost while Balanced and High retain the sharper path.
- Harden fixed-step timing against malformed or backwards animation timestamps so one bad browser frame cannot poison simulation interpolation or the FPS estimate.
- Reduce pooled crash VFX terrain queries to one shared impact-point sample per update, preserving the fixed particle burst while trimming crash-time CPU work.
- Couple PAPI emissive intensity to the shared daylight envelope so approach cues stay restrained by day and readable at night without extra lights or geometry.
- Make the procedural F-35's existing nozzle petals flex with engine power and afterburner through a bounded, cached response without adding geometry or draw calls.
- Freeze static runway and airfield mesh matrices after construction while preserving parent reseed transforms and animated windsock fabric, trimming render-loop CPU work without new draws.
- Limit gamepad polling to a responsive 30 Hz live-flight budget, skip it on title and pause screens, and clear stale controller state on blur or teardown.
- Add semantic altitude, vertical-speed, and airspeed meters plus cached polite/urgent HUD announcements so live telemetry remains accessible without extra per-frame DOM churn.
- Drive the runway PAPI from the aircraft's runway-local glide angle, with cached four-lens material updates and a neutral pattern outside the approach corridor.
- Drive the runway windsock from resolved weather wind direction and strength in runway-local space, with cached updates and no new draw calls.
- Add deadbanded climb and sink colors to the signed vertical-speed HUD readout, improving landing readability without extra scene work or DOM churn.
- Let the optional GLB aircraft replacement hydrate after the playable runtime is ready, so a missing or slow model request cannot block the title screen or first flight.
- Replace per-streak rain sine evaluation with pooled sway values, preserving wind and storm drift while reducing heavy-weather CPU work.
- Drive the existing F-35 nose gear from runway yaw input, smoothly recenter it in the air, and reset it between flights for clearer takeoff and rollout feedback.
- Code-split the optional GLB aircraft loader from the initial bundle, preserving the procedural F-35 fallback while reducing startup payload and keeping replacement teardown intact.
- Add a responsive flight HUD frame for narrow and short browser windows, separating compact instrument groups and wrapping banners while preserving the desktop presentation.
- Stage streamed settlements out of the title hero, preserving their generated cache while keeping the runway and aircraft readable and restoring the layer on flight start.
- Compact expired landing dust and smoke with swap-pop removal, eliminating per-frame array shifts while preserving the fixed pooled touchdown effect.
- Route loaded-tile contact checks through one caller-owned height and land/water record, removing rich surface allocations from collision sweeps while retaining the metadata fallback.
- Make chase-camera ground occlusion distance-aware, trimming redundant close-rig terrain probes while preserving full sampling on long sightlines.
- Split visible mesh height queries from richer contact metadata so camera, AGL, collision-clearance, and landing-effect hot paths avoid redundant climate sampling.
- Reuse swept-contact results in the flight model so high-speed collision probes avoid per-sample object allocation while preserving the existing crash and landing envelope.
- Keep dark airframe panels readable at night with a bounded cool emissive fill that fades out in daylight without adding lights, meshes, or draw calls.
- Scale instanced cloud draw ranges with graphics quality and skip hidden cloud simulation work on reduced budgets, keeping Low atmospheric performance predictable while High stays unchanged.
- Add a pooled fighter-style heading tape with cardinal marks and a centered caret, driven by cached heading telemetry without new scene geometry or draw calls.
- Give existing flight banners distinct info, success, and danger treatments so normal feedback no longer reads like a crash alert.
- Tie pooled rain and snow simulation plus draw ranges to the Low, Balanced, and High graphics presets so weather costs match the selected budget.
- Compact expired pooled crash particles during the effect tail, reducing needless simulation checks while preserving deterministic visuals.
- Gate render submissions during WebGL context loss and announce recovery so browser GPU resets do not hammer a dead renderer.
- Announce `COCKPIT VIEW` or `EXTERNAL VIEW` when `C` toggles the camera, making view changes readable at speed.
- Add a cockpit velocity-vector marker projected from the aircraft's real motion, keeping slips and climbs readable without changing physics or render budgets.
- Restore the cockpit canopy rails, brow, and coaming in first-person rendering by placing the camera in the scene graph and removing it safely during teardown.
- Keep the takeoff brief on the title screen and announce `AIRFIELD READY · PRESS PLAY OR ENTER` when world setup finishes.
- Show a short click-to-reenter cue when fullscreen drops unexpectedly during active flight, while keeping intentional menu exits quiet.
- Show gate, time, and landing score contributions on the completion card so every run explains its total without changing scoring rules.
- Harden the completion results dialog with semantic labeling, a contained Tab loop, focus restoration on retry, and teardown-safe listener cleanup.
- Add a short takeoff briefing banner on Play, Retry, New World, and `R`, making the first action readable without changing the flight model.
- Pause active flight on window blur as well as tab hide, using the same guarded path and requiring an explicit resume after focus returns.
- Contain Tab navigation inside the active pause or settings panel and release the focus trap during runtime teardown.
- Improve menu keyboard flow with modal semantics, heading focus on subpages, and focus restoration after closing pause or settings.
- Route menu, results, and preference controls through one idempotent listener bag so runtime teardown removes every UI callback before a remount.
- Release graphics and audio preference listeners during runtime teardown so remounted scenes cannot mutate disposed renderer or audio state.
- Honor the browser's reduced-motion preference in camera shake, touchdown impulse, and afterburner sway, including live preference changes.
- Add a restrained cockpit canopy frame and dashboard coaming to first-person view, with no external-camera draw cost and explicit teardown.
- Add Low, Balanced, and High graphics presets to the pause menu. Low disables shadow-map work and caps adaptive pixel density, while higher presets retain progressively larger budgets. The selected preset persists locally and can be changed without restarting the flight.
- Add a persistent audio-volume slider with smooth master automation, keeping the existing mute toggle and event cues intact.

## 2026-09-11

### Juice

- Add pooled landing scrub dust and tire smoke on touchdown and high-speed rollout, reusing fixed meshes so retries do not allocate new GPU resources.
- Add a cockpit-only high-speed canopy fog/vignette that scales with IAS and stays quiet under reduced-motion preferences.
- Soften the live gate and HUD nav cue when the jet is near the active checkpoint, keeping the stronger pass flash for the actual crossing.

## 2026-09-07

### Settlements

- Add rare 17-21 km procedural cities with 650-1,600 buildings and irregular villages in varied sizes.
- Make city and village terrain-review destinations search outward from their anchor cell so generator tuning cannot leave the review page blank.
- Make the regional-road review search for a valid connectable settlement pair and frame the route at a useful flight-scale height.
- Replace repeated grids with asymmetric districts, bent approaches, branches, dead ends and terrain-following roads.
- Mix blocks, slabs, pitched hangars, octagonal towers and stepped skyscrapers.
- Rebalance city silhouettes so towers no longer dominate: stepped cores are rarer, hangars and slabs fill districts, and non-tower buildings regain pitched roof variation.
- Render flat-roof hangars with shared gabled canopies so industrial halls have a distinct silhouette without extra per-building meshes.
- Fit dry, gentle lots to existing terrain, with biome-specific architecture and oversized buildings for flight-camera readability.
- Stream instanced buildings and roofs, precompute terrain suitability in a worker, and include building collision.
- Connect selected nearby settlements with off-thread regional routes, gentle approaches and readable center markings.
- Add batched pale edge strips to regional connectors so long links retain a readable road silhouette through haze.
- Mark wet route spans as bridge decks and render them with a separate concrete-toned material, keeping river crossings visually distinct.
- Feed blended rain and snow intensity into settlement streets and bridge decks so the road network shares the same weather response as terrain.
- Feed the same values into settlement facades and roofs, with wet walls and snow-catching horizontal roof surfaces.
- Share the atmosphere daylight factor with instanced facade windows so settlements gain subdued daytime glazing and warm night lights without extra meshes.
- Add batched local street centerlines so district roads remain legible from the chase camera without per-segment draw calls.
- Add settlement destinations and a chase-camera scale check to the terrain review.
- Rework settlement morphology so villages use rare hamlet, ribbon, crossroads and basin profiles with varied radii, loops and oversized landmark buildings; cities remain rare, broad and dense.
- Rebalance city districts so towers and stepped forms stay rare landmarks while slabs, halls, blocks, and biome-specific facade palettes carry the wider skyline.

### Terrain

- Add broad ridge chains, foothill belts, long alpine valley cuts, dry plateau shelves, and rare deterministic volcanic calderas.
- Keep green and wet provinces smoothly rolling while reserving harder erosion profiles for dry and alpine regions.
- Retune mountain and snow palettes so high relief keeps readable rock and cool shadow detail instead of clipping to white.
- Expand settlement site search to preserve rare giant cities as terrain relief becomes more expressive, and allow villages in wider hill provinces.

### Water

- Replace the repeated three-spoke lake layout with one to three independently placed basins per catchment.
- Make seas occasional, smaller landmarks with broader irregular shore distortion rather than default oversized oceans.
- Improve water shading with clear teal shallows, deep blue centers, foam-tinted edges, and moving specular glints.
- Preserve fixed water levels and independent terrain/water meshes while keeping river width and route continuity deterministic.
- Add higher-elevation tributaries that join trunks from dry ground, creating connected branching drainage instead of isolated strips.
- Add moving low-contrast shoreline foam breakup and explicit water bounds for faster streamed-tile culling.
- Couple rain and snow to the shared water shader so precipitation changes ripple, foam, glint, and cool surface tint without rebuilding water geometry.

### Terrain readability

- Feed continuous ridge, valley, plateau, and caldera signals into terrain vertex colors so distant terrain keeps geological structure without extra draw calls.
- Add deterministic exposed-rock bands and cool valley shading to snow and mountain materials so alpine relief remains legible at flight distance.

### Weather

- Replace abrupt random preset jumps with seeded fronts that move through believable neighboring conditions.
- Blend fog, daylight, three cloud decks, wind, gusts and precipitation continuously over each transition.
- Feed blended rain and snow intensity into streamed terrain materials so wet fronts darken the ground and snow cools high relief without rebuilding chunks.
- Add wind-driven rain streaks, storm-darkened skies and lightning flashes.
- Batch every cloud puff into three instanced deck draws instead of hundreds of individual meshes.
- Add instant weather selection to the terrain review for visual and performance QA.

### Audio

- Afterburner engage cue: short rising whoosh (edge-triggered, not every frame).
- Touchdown and crash cues use brief noise bursts plus tones for clearer impact feel.
- Gate and circuit-complete cues unchanged; effects still respect mute (crash fires on the crash frame before mute).


## 2026-09-04

### Audit follow-up

- Spawn search no longer throws. Failed searches retry inland pads (never the origin ocean disk) and reseed keeps the live world if a replacement cannot be validated dry.
- Rendered water and collision now share one surface (ocean at sea level, inland water at 0.35 m).
- Near the jet, contact/AGL sample the visible chunk triangles so physics cannot miss the mesh. Far tiles promote and demote LOD (with hysteresis) instead of staying at their spawn resolution.
- Contact is swept along the motion path. Cliffs and ridges crash instead of elevating the jet. Water ditching and inverted/obstacle hits crash.
- Gate passes require a forward plane crossing. The HUD arrow is projected through the active camera.
- Simulation uses a fixed 60 Hz step with bounded catch-up. The jet and camera interpolate between physics poses so high refresh rates do not jitter. Pause, results, and a hidden tab freeze weather and daylight.
- Snow is a world-space wrapping field with round flakes, updated every rendered frame so it no longer stutters with the 60 Hz sim.
- Menu keys no longer leak into flight. Tab/Enter work on title and pause. **R** rolls a new world; pause/results Retry keeps the same course.
- Afterburner, plume, audio, and HUD share one engine state. Afterburner will not light with the throttle closed; ENG% stays the lever.
- Circuit is a scored run (time, gate accuracy, landing) with a results screen and locally saved bests. Event cues play on gates, landing, and crash.
- Stall / low-alt warnings are retuned and enabled.

### Audio

- Engine rumble and wind hiss via Web Audio (procedural noise, no sample files).
- Rumble follows throttle and afterburner; wind follows airspeed.
- AudioContext resumes on Play; muted on title, pause, and crash.
- Short procedural cues for gate, circuit complete, landing, and crash.

## 2026-08-13

Session wrap. Arcade flight is playable: take off, fly the circuit, crash or land, reset.

### Play

- Cockpit camera locks to the jet. Q/E still roll.
- Engine percent is a speed target (50% holds about 500 kts, 100% about 1000). Afterburner goes a bit past that.
- Shift / Ctrl spool the lever slowly so you can set a precise percent.
- Afterburner no longer shows an AB badge. The ENG bar still fills.
- Crash is a fireball with arcing burning globes, camera punch, and no freeze. Press R for a new world.
- Next-gate cue: HUD arrow, range, altitude, and a beacon on the live ring.
- Airfield dress: hangar, tower, apron, PAPI, windsock, floods, fence.
- Title: Play, Controls, Game info.
- In flight, Esc opens pause (resume, fullscreen click toggle, quit to title). F is not fullscreen.
- Esc in fullscreen opens pause instead of leaving fullscreen (Chromium Keyboard Lock). Hold Esc is still the browser escape hatch.

### World / spawn

- No more fake flatten of the whole departure corridor.
- Spawn only on naturally flat inland ground (not ocean or coast).
- A short disk around the strip is leveled to that pad height so the runway sits flush.

### Fixes

- Crash and landing use impact speed before the ground clamp.
- Flying into a cliff no longer elevators you onto the slope.
- After a landing you can take off and crash again.
- Title C / N / R no longer leak into the first Play frame.
- Held keys survive Play / R (except Space/Enter used to start).

### Docs / tools

- README and this changelog match current controls and features.
- Hidden map-gen overlay for agents: `?debug=1` (not shown in normal play).

## Earlier

Arcade core, streaming terrain, day/night, weather, HUD/ADI, mission rings, procedural F-35, title screen, fullscreen keyboard lock.
