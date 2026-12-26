# Bounded regional flight network

Start the development server with `npm run dev -- --port 5358`. Open [the regional network](http://localhost:5358/?terrain=rewrite&network=regional&seed=219) and choose **Launch flight**. Use [the reverse start](http://localhost:5358/?terrain=rewrite&network=regional&seed=219&regionalStart=reverse) to approach from the other end. Both selectors belong to the existing development-only rewrite entry. The [Step 2 fork](../rewrite-fork/README.md) keeps its original URL. The ordinary production Launch opens the cylinder.

## Connections and validation

Three 6 km regions contain twelve curved arms, three four-way confluences and two outer return passages. The approaches rise to ochre upper collars and descend to wider slate collars. Neighboring regions independently derive each collar’s position, orientation, radius and material from the version, seed, sorted region pair and lane. The quintic arm blend meets each collar with zero transverse velocity and curvature. The half-circle at each outer end carries the pilot into the other lane.

The planner evaluates **28 directed arrivals and 40 legal onward maneuvers**. It traces predecessors from each distant return passage separately. A maneuver through a sealed passage or a mismatched turn cannot establish onward reachability. Tests seal both lanes of an otherwise connected graph, isolate a cycle, block a throat and insert an impossible turn at a paired collar. The validator rejects each case. Local relief tries full depth, half depth and the clear reference profile in order, validating each candidate. Seed 219 selected the second candidate. This bounded fixture establishes continuation within the three regions.

The world records aperture crossings from the jet’s Cartesian motion. Passage history remains stable while paths overlap and changes only across an opening connected to the current passage. At Launch the tracker slices its apertures from the same triangles used for contact. This includes the flared edges of angled mouths. The surface lofts shell strips along separated approaches and uses local volume patches where tunnels split, reconnect or turn. Every mesh edge of the seam fixture is paired with an oppositely wound edge. The measured three-region surface contains 381,660 triangles, 11,449,584 bytes of vertex and surface index buffers, and 4,579,920 bytes of additional draw indices.

All 24 through-junction choices give the same opening history under reordered region generation and arrival visitation. Two launches of the same browser page, separated by a reload, submitted actual regional worker jobs in different orders and delivered their replies in different orders. Positions, normals, colors, draw-surface indices and face material flags matched byte for byte. Both launches produced the same aircraft position, passage and downward clearance. See the worker orders and buffer digests in [evidence.json](evidence.json).

## Flights from Launch

These flights used keyboard-event replays of the existing manual controls. An offline harness authored key tapes against the stock integrator. Each browser replay clicked **Launch flight**, sent the recorded events and retained the whole bounded surface. Each run observed four worker requests before Launch and zero requests during flight.

| Tape | Distance flown | Peak measured speed | Minimum downward clearance | Destination |
| --- | ---: | ---: | ---: | --- |
| Upper, forward | 18.344 km | 500 m/s | 204.4 m | Front lower arm in region 1 |
| Lower, forward | 18.341 km | 300 m/s | 217.3 m | Same front lower arm |
| Upper, reverse | 18.344 km | 500 m/s | 202.0 m | Back lower arm in region −1 |
| Lower, reverse | 18.341 km | 300 m/s | 225.2 m | Same back lower arm |
| Continuous outer loop | 26.657 km | 300 m/s | 192.0 m | Front return from lower to upper, then onward through the junction to the back lower arm |

The two direct routes cross eight identified openings apiece. The continuous loop crosses twelve. Speed is measured from displacement per simulation step at the existing flight scale. The 16 m airframe calibration, flight integrator, cameras and control bindings are shared with the existing game.

The first fork shows both openings in the [forward approach](views/upper-forward-260.jpg). From that frame to the sampled upper mouth, the jet flew **2.669 km in 5.60 s**, accelerating from about 412 m/s to 500 m/s. The corresponding lower line covered **2.665 km in 9.60 s**. The reverse samples gave the same distances and times. These lines allow the boost tape to clear without braking. For comparison, the existing 500 m/s braking calibration used 1.95 km to reach 300 m/s, 2.88 km to reach 195 m/s and 3.51 km to reach 105 m/s. One illustrative second to recognize a cue at 500 m/s adds 0.50 km. Recognition time was not measured.

All four direct tapes and the continuous loop cleared with initial offsets of (+5,+5) m and (−5,−5) m, and with a 40 ms delay in subsequent key changes after frame 100. The reverse lower tape hit terrain with an 80 ms delay. The original Step 2 reverse brake tape also remains sensitive to a 40 ms shift. These figures describe the measured lines; they establish no universal safe input deadline.

## Surface contact and inspected views

The [upper arm](views/upper-forward-400.jpg) climbs through banded ochre rock. The [lower arm](views/lower-forward-660.jpg) opens into a wider slate bend. The [reverse junction](views/upper-reverse-300.jpg) shows both openings from the far side. The [lower return approach](views/lower-reverse-660.jpg) bends in the opposite screen direction. The [outer loop](views/loop-2041.jpg) leads back into the connected network. The lower slate surface has less visible texture than the banded upper arm.

A deliberate [wingtip strike](views/wing-171.jpg) selected hull sample 9 on rendered face 365111. The [tail-fin strike](views/tail-361.jpg) selected sample 11 on face 89321. The tail approach read 586 m AGL just before overhead contact. AGL follows the floor below the jet while the hull can hit the ceiling. A third descending tape hit face 61839 with sample 6. The reported contact points landed on those triangles to less than 0.000001 m. The browser and offline replays agreed on the first contacting sample and face. The route checks compared sampled browser AGL with first downward hits within 0.02 m. The triangle checks also probed just inside and outside the visible aperture boundary.

## Frame timing

On cloud SwiftShader at 1920 × 1080, median, p95 and maximum frame intervals were **1045.5, 3990.1 and 6398.1 ms**. 50 of 59 exceeded 16.67 ms. At the final measured pose, the renderer submitted 248,484 triangles across 168 terrain draw calls.

The separate 960 × 540 capture harness suppresses draw submissions between photographs. The 1920 × 1080 profile submits ordinary draws and records native animation-frame intervals using a fixed 40 ms simulation step. **60 FPS on an Iris Xe laptop with 16 GB RAM remains unverified.** The geometry and reload checks cover bounded prelaunch generation only.

## Reproduce

Use Node 22 and `npm ci`. From the checkout root run the following commands.

1. `node scripts/regional-replay.mjs` authors and independently plays the keyboard tapes, including offset and timing perturbations.
2. `node scripts/regional-browser.mjs` opens the game on port 5363 and captures its actual flight cameras. The raw tapes, screenshots and snapshots are under `artifacts/terrain/step3-*`.
3. `node scripts/regional-reload.mjs` verifies independently shuffled worker submission and delivery across a real page reload on port 5365.
4. `node scripts/rewrite-fork-profile.mjs regional` measures 60 submitted frames on port 5364.
5. `npm test`, `npm run build` and `npm run cylinder:smoke` verify regressions, metadata, TypeScript, production bundling and production Launch. The [snapshot check records](checks/) retain the full-suite results for the individual commits.

[Feature PR #88](https://github.com/DanielMellen-University/Blackout/pull/88) contains the branch history. The machine-readable [flight and timing evidence](evidence.json) includes crossings, approach lengths, first impacts, frame intervals and reload hashes.

Each successful tape checks a 50 m clearance sphere along every movement segment. The default production cylinder smoke also passed. An earlier cylinder traversal test timed out during concurrent SwiftShader work and passed on a full-suite rerun. The regional tests emit their filenames on completion in GitHub Actions.
