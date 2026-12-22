# Bounded fork flight proof

Run `npm run dev -- --port 5358`, open [the development fork](http://localhost:5358/?terrain=rewrite&seed=219), and choose **Launch flight**. Seed 219 is the single fixture. Add `&forkStart=recovery` to start at the far end facing back into the squeeze. Add `&forkMesh=blocks` for the sparse-block comparison. The ordinary Launch uses the existing cylinder. Production ignores these selectors.

## Terrain choice

Both candidates sample the same five connected passage curves and the same banked rock arch and local basin in calibrated metres. Sparse blocks extract the whole boundary on a 16 m lattice. The selected hybrid lofts oriented collar rings through uncomplicated stretches. It keeps local volume patches at the wet arch and shoreline, fork, tight hairpin, branch reunion, squeeze and end caps. An earlier loft crossed a shoreline and changed two first-hit material identities. Extending the local volume patch resolved both discrepancies.

| Same fixture and queries | Sparse blocks | Swept shells and local patches |
|---|---:|---:|
| Triangles | 887,264 | 699,428 |
| Position, colour, normal and surface index buffers | 26,617,848 B | 20,982,768 B |
| Additional draw indices | 10,647,168 B | 8,393,136 B |
| Face material IDs | 887,264 B | 699,428 B |
| Cold mesh build, Node 22 | 5,942 ms | 4,067 ms |
| Contact-index build | 95 ms | 74 ms |
| Peak process RSS, including Vite and JS allocations | 518,764 KiB | 430,992 KiB |
| 1080p SwiftShader frame interval, median / p95 / worst | 667 / 1,705 / 1,843 ms | 749 / 1,806 / 1,897 ms |
| Final fork frame, submitted triangles / draw calls | 81,942 / 16 | 74,294 / 16 |

The hybrid uses 21% fewer triangles, builds faster and uses less memory. Its slower measured software frame intervals remain a performance limitation. The frame comparison uses 60 normally submitted frames through the fork with native animation-frame delivery, identical 40 ms simulation steps, camera and key inputs. Of 59 intervals, 45 for blocks and 51 for shells exceeded 16.67 ms. The separate screenshot harness suppresses submissions between photographs. **60 FPS at 1920 × 1080 on Iris Xe and 16 GB RAM remains unverified.** Full interval traces and run measurements are in [evidence.json](evidence.json).

Both meshes pair each undirected edge exactly twice with opposite winding, including collar joins. Reversing block traversal preserved each representation's oriented triangle signature, bounds and all sampled clearances. The 1,905 directional comparisons had zero missing hits or land/water disagreements. Absolute clearance differences were 0.22 m at p95 and at most 2.88 m, in the cavern on a lateral ray approximately 365 m long. The collision index and spatially bounded draws reference the same immutable triangle coordinates. The 155 draw batches have bounds derived from all three vertices of every submitted triangle.

## Flights from Launch

| Keyboard replay | Observed result |
|---|---|
| Brake arm, outward and back | Both flights crossed the upper hairpin and reached the opposite end. At outward frame 1,000 the jet remained on the brake arm at (1, 591, 4,906) m above the entry cylinder. |
| Boost arm, outward and back | Both routes cleared with Shift held and zero brake commands, including the common squeeze. |
| Continuous reversal | The jet braked, turned inside the recovery chamber and flew back to the entry in one 169.8 s flight. |
| Late fork choices | Two approaches leaned toward the other opening before committing. Both reached recovery while subsequent worker messages were withheld. |
| Arch over water | The straight line cleared the underside. A separate climb crossed the crown at full boost. Over the crown the HUD read 58 m to rock, then returned to the water below. |
| Intentional impacts | Right wingtip sample 14 and tail-fin sample 11 hit the stone underside first in separate flights. A descending approach hit water at y = −105 m. All three measured points lay within 10⁻⁷ m of the reported rendered triangle. |
| Flight scale | Measured displacement in simulation time reached 300.000 m/s on the cruise replay and 500.000 m/s under nitro. Flight uses the existing integrator, hull, calibration and keyboard authority. |

The development adapter builds the entire bounded mesh before Launch and retains both arms during the flight. The browser harness delayed the initial worker request by 750 ms and withheld all later requests. Every replay observed one prelaunch message and zero calls after Launch. These checks cover the bounded fixture. They do not establish an endless streaming budget.

### Braking window and tolerances

After the arch, the narrow opening and its rust-coloured wall were visible in chase, orbit and cockpit at frame 350, at 500 m/s. The reference brake input began at frame 361. A successful later tape first braked at frame 464, **4.56 s after that observed cue**. The full-boost counterexample struck rock in the hairpin. Brake-onset trials were sensitive to the line: one trial at z = 6,500 m struck the wall, while a later trial at 6,700 m cleared on a different bank. The reported margin belongs to a successful replay and is not a universal safe deadline. Pilot recognition time has not been measured in a human study.

All four reference tapes also cleared with initial x/y offsets of (+5,+5) m and (−5,−5) m. Delaying all subsequent key changes after frame 350 by 40 ms cleared the forward brake arm and both boost runs. The reverse brake arm struck rock. At 80 ms both brake-arm tapes struck rock and both boost runs cleared. These are open-loop errors without pilot corrections. On an identical successful tape, both mesh candidates produced the same final position and aircraft attitude. Sampled chase-camera quaternions on the forward brake flight were identical.

### Inspected views

The arch silhouette and blue basin are distinct in [cockpit](views/wet-arch-cockpit.jpg). At full boost the two openings are visible in [chase](views/fork-500-chase.jpg), [orbit](views/fork-500-orbit.jpg) and [cockpit](views/fork-500-cockpit.jpg). The [return approach](views/reverse-approach.jpg) shows the corridor bending left at 500 m/s before the reverse tape brakes. The narrower outward throat is visible to the right of the wider bend. The [overflight](views/above-arch.jpg) records the 58 m deck reading. The [banked approach to impact](views/wing-before-impact.jpg) shows the wing beside the rock and water below. The [hairpin](views/braking-hairpin.jpg), [stacked return](views/stacked-return.jpg), [exit squeeze](views/exit-squeeze.jpg) and [recovery chamber](views/recovery.jpg) show the course from the existing flight cameras. The coarse shoreline has visible facets. No camera retuning was used.

## Reproduce

Use the pinned Node 22 runtime and `npm ci` from the repository root.

1. `node scripts/rewrite-fork-replay.mjs shells` and `node scripts/rewrite-fork-replay.mjs blocks` author keyboard tapes with the stock integrator, then replay them open-loop. Only the verification script reads route points while authoring. The running game receives ordinary keyboard inputs.
2. `node scripts/rewrite-fork-browser.mjs` replays the shell tapes from **Launch flight**. `FORK_MESH=blocks node scripts/rewrite-fork-browser.mjs brake-forward boost-reverse` repeats two of the same tapes against blocks. Raw screenshots and snapshots are under `artifacts/terrain/step2-browser*`.
3. `node scripts/rewrite-fork-geometry.mjs blocks` and `node scripts/rewrite-fork-geometry.mjs shells` measure geometry and ray hits. Repeat each with `--reverse` to check traversal order.
4. `node scripts/rewrite-fork-profile.mjs` runs the separate 1080p software frame comparison. For the braking sweep, append `brake-at-4700 brake-at-5000 brake-at-5300 brake-at-5600 brake-at-5900 brake-at-6100 brake-at-6300 brake-at-6500 brake-at-6700` to the shell replay command.
5. Run `npm test`, `npm run build` and `npm run cylinder:smoke` for the regression suite, typecheck, production bundle and normal production Launch.

The complete Node 22 regression suite (429 tests in 70 files), version check, TypeScript check, production build and normal production browser smoke passed. [PR #86](https://github.com/DanielMellen-University/Blackout/pull/86) starts from Step 1 main `f384a950e2a9655d57ade059434568908c2c6092`.

Step 3's region contracts and open-ended network are the next approved milestone for a separate session.
