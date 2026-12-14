# Cylinder landscape

Blackout's default world is the inside of a 96 km diameter cylinder. Its circumference wraps after about 302 km. Along the axis the game keeps generating terrain as you fly. The terrain is not a repeating map or a painted end cap.

## Try three worlds

Open a seed link on this build and press **Launch**. The seed selects the first flight only. Pause and camera changes keep the world. Restart, R and Fly again choose a new one.

| URL suffix | What to look for in Chase |
| --- | --- |
| `/?seed=616` | Follow the broad blue inlet between cold slopes, then climb to see the shore behind the headland. |
| `/?seed=43819` | Compare the tight bend, warm banks and high sandstone walls with the wider inlet. |
| `/?seed=2450242805` | Leave the branching channel, climb under boost and turn toward the open axis. You should see the far wall curve overhead and the terrain continue toward the centre of the view. |

The same number can produce different terrain on older builds. The separate `/?terrain=flat` and `/?terrain=v2` options load the previous archipelago; `/?terrain=classic` loads the original inlet. These worlds do not use the cylinder generator or its seed-link handling.

## Try an inland start

Open one of these links and press **Launch**:

- `/?seed=2020180402&start=upland&startVersion=1` starts above a golden valley with a lake and snowy ridges ahead.
- `/?seed=379243342&start=upland&startVersion=1` starts on a shelf looking across a broad blue channel toward green grassland.
- `/?seed=359703551&start=upland&startVersion=1` starts in a green pass below a snow-covered range.

The jet starts 810 m above the surface at a different place on the same map. The terrain and controls are unchanged. The route finder checks 36 km straight ahead (12 seconds at cruise, less under boost) and looks for dry ground under the flight path for the first 12 km. You can still see water nearby. Watch for rising ground and steer or climb before the route ends.

Use `/?start=upland` for a random inland flight. Restart, R and Fly again try another world with the same preference. If a safe inland route isn't found, the flight starts at the coast instead. **Copy world link** preserves the actual start: inland links include the version and coastal links use only the seed. A plain seed link, unknown version or ordinary launch always keeps its original coastal route.

## What changes as you fly

- **Land and water.** A seeded network of basins and tributaries cuts across folded highlands. Some channels join, some open into bays, and others start as high dry passes. Gently graded banks keep the waterline close to the same place at different viewing distances. High lakes sit inside their own rims. The water levels are fixed, not a flow simulation.
- **Climate.** Broad regions blend between tundra, maritime, prairie, steppe, badlands and dunes. Elevation, slope and exposure affect the rock, soil and snow within each region. A climate transition changes the material, not the collision surface.
- **Lighting.** The light direction follows the local curve of the habitat. Nearby slopes, water and the aircraft share a soft shadow field built from the distant terrain grid. The distant wall uses simpler shading. The open axis looks warm toward the light and cooler looking back.
- **Distance.** Coarser geometry continues in both axial directions. Rows wholly outside the camera view can be skipped without changing the sampled world. The axial fade starts at 1,320 km and ends at 2,650 km; peaks can block a view much sooner. This is not a promise of full-resolution detail at those distances.

The active field starts in `rebuild/cylinderTerrain.ts` and uses `cylinderGeology.ts`. The older `cylinderLandscape.ts` is retained for comparison, not used by normal flight. Contact and altitude above ground (AGL) use the fine grid even when the view switches to a coarser one. Over water, AGL measures to the surface rather than the bed. The 34 km terrain limit and 38 km flight ceiling are measured from the shell, not from the ground below the jet.

## Repeat the visual check

Use Node 22 and run `npm ci` once. From the repository root, run these commands one at a time:

```sh
npm run cylinder:shots -- --landscape
npm run cylinder:shots -- --landscape --low
```

Each run builds the production game, launches the three seeded flights through the menu and checks the HUD against the flight simulation for 327 fixed steps. It captures launch and two later views per world. The high route reaches 5,000 m/s before turning down the axis; the other two use the same climb inputs over different coasts. Compare the nine images, `contact-sheet.png` and `routes.json` under `artifacts/terrain/cylinder/landscape/` and `artifacts/terrain/cylinder-low/landscape/`. The low run uses `?quality=low`, which also simplifies distant shading. The in-game Screen detail setting changes pixel count alone.

For separate checks, run `npm run cylinder:smoke` for launch, pause, restart and graphics recovery, or `npm run cylinder:shots -- --impacts` for land and water contacts. Fixed-step shots and software-rendered cloud timings do not establish hardware FPS. To measure a specific machine, run `npm run cylinder:profile -- --hardware` there and check which renderer the report lists.
