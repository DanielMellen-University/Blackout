# Blackout · 4× landscape flight comparison

Open this branch and press Enter to fly the inside of the cylinder. The published flat rebuild is unchanged. A and D turn the jet. Turn, pitch and roll ease to a stop when released. Short taps make smaller corrections. Shallow banks begin leveling after three seconds without steering or rolling. Press Esc to pause or resume. Use Main menu to leave a flight. Choose Customize to change your paint. The previous /?flight link still works.

This separate comparison keeps the same cylinder, terrain, lighting and aircraft as the standard landscape preview. It changes how fast the jet travels and where it starts over that terrain. **The HUD reads 3,000 m/s at cruise and 5,000 m/s under full boost; level travel is 12 km/s and 20 km/s respectively.** The clock, controls and roughly one-second boost and release ramps run at normal speed. AGL is still the actual distance in metres to the surface directly below the jet, including water. The flat worlds keep their original speeds.

**First flight:** try `/?seed=616` and launch. Look for the inlet from about 4,292 m AGL. Hold W for a little over half a second, let go, then use a similar tap on S to level off. Steer with A/D toward a gap before holding Shift. The starting altitude and heading vary by seed. A higher start buys time but it is not autopilot: at full boost the jet can reach the next ridge in seconds.

Every normal launch and restart, including R and Fly again after impact, generates a fresh world. Resuming a paused flight or switching cameras keeps the current world. Cross the ridges to find plains, dunes, glaciers and sandstone country. The ground continues generating as you fly.

The pause and impact screens show the cylinder world number and offer Copy world link. To revisit one manually, open `/?seed=43819` (a much higher departure) and press Launch once. The menu previews that same world before takeoff. R, Restart and Fly again still create a fresh random world; the link selects only the first Launch. Share the link on this same build: the seed alone does not select 4× travel or preserve your camera, worker or graphics settings. This build uses elevated starts, not the experimental inland start.

Use Node 22 and run `npm ci`, then `npm run dev -- --port 5204`. Open the root URL printed by Vite. For a production preview, run `npm run build` and `npm run preview -- --port 5204`. Use `npm test` for the active tests and `npm run typecheck` for the game.

| Keys | Action |
| --- | --- |
| Enter / Esc / R | Fly or resume / pause / restart in a new world |
| A / D | Steer left / right |
| W / S | Climb / dive |
| Q / E | Roll |
| Left Shift / Space | Unlimited boost to an indicated 5,000 m/s / brake |
| C | Cycle chase, orbit and cockpit |
| M | Toggle optional engine and wind sound |
| Middle drag / wheel | Look around / zoom in external views |

A paused flight or impact screen does not keep requesting graphics frames. With the browser or OS set to reduce motion, the main menu also rests between input and resize events; Customize keeps its live aircraft preview. The menu rests whenever the window loses focus and animates again when you come back. If the browser temporarily loses graphics, flight pauses so you can resume the same world and position after it recovers.

Sound starts off. Toggle it with M or in How to play. The game remembers your choice on this browser and fades sound out on pause or impact.

In the cylinder, How to play also lets you lower Screen detail without changing view distance, resetting your flight or reloading. The normal menu remembers the setting; the optional `/?quality=low` link still loads the leaner far-wall shader and disables anti-aliasing at launch.

The world, flight model and presentation live in `rebuild/`. Shared camera code is under `src/`. The original game and its documentation remain on the LEGACY branch.

## The cylinder

See the [cylinder landscape guide](docs/blackout-cylinder-landscape.md) for the six climates, three seed links and a repeatable axial climb and two cross-country flights with `npm run cylinder:shots -- --landscape`.

To inspect the full shell in flight, press C once for Orbit and drag upward with the middle mouse button held. Then drag sideways to look around the aircraft without changing its course. The distant wall bends around you; the open direction follows the cylinder’s long axis.

Run `npm run cylinder:shots` to recreate nine normal chase-flight screenshots: launch, approach and boosted climb in three fixed seeds. Results are in `artifacts/terrain/cylinder/`, with a contact sheet and coordinates, speeds and clearance in `routes.json`. The command builds the production version, uses its normal Launch button and checks the live HUD every step. No test hooks ship in the game. To capture other seeds separately, pass up to eight numbers, for example `npm run cylinder:shots -- 73 616`; those outputs go in a `seeds-…` subfolder. Set `CHROMIUM_PATH` to use a local Chromium executable. It captures fixed simulation steps, not a frame-rate benchmark. Run `npm run cylinder:shots -- --ceiling` for the fixed deep climb, all three cameras near the ceiling and a controlled recovery. Its separate contact sheet records altitude over the surface; the 38 km ceiling itself is measured above the shell. Run `npm run cylinder:shots -- --orbit` for a chase climb and level flight followed by eight overhead Orbit bearings in each of two fixed worlds. It uses normal camera controls, switches to Cockpit and back to Chase after each sweep, and writes to `artifacts/terrain/cylinder/orbit/`. Add `--low` to compare the same flights in the lower-detail preset without overwriting the standard captures: `npm run cylinder:shots -- --orbit --low` writes to `artifacts/terrain/cylinder-low/orbit/`. The route coordinates and HUD readings are comparable; this is not an FPS test. To repeat the two land/water contacts and verify Fly again, Pause/Resume and R using the actual menu, run `npm run cylinder:shots -- --impacts`. Its screenshots and exact contact coordinates are in `artifacts/terrain/cylinder/impacts/`. Run `npm run cylinder:shots -- --descent` to repeat a full-boost descent through all three terrain-detail switches in two worlds, then return to level flight. The matched approach/departure views and clearance records are in `artifacts/terrain/cylinder/descent/`. This is a visual and flight check, not an FPS test.

Run `npm run cylinder:smoke` for a quick production-browser check of normal launch, menu rendering on focus, the hangar, the HUD, world links, restarting, screen detail and graphics recovery. It uses a test clipboard and never writes your system clipboard. Like the image captures, it supports `CHROMIUM_PATH` to choose an installed browser.

For a matched 4× comparison of Standard and Reduced detail, use `npm run cylinder:profile`. It builds production, flies world 73 for 5.4 simulated seconds four times with the same controls, and saves frame gaps, game callback time and draw counts in `artifacts/terrain/cylinder-profile/results.json`. This defaults to software rendering. On your own machine, `npm run cylinder:profile -- --hardware` uses installed Chrome without forcing software rendering; check the renderer in the report. Browser frame gaps and JavaScript work are separate measurements.

This comparison uses a 48 km radius, 96 km interior diameter and approximately 302 km circumference. Fly around it to return to the same ground, or follow the unlimited, seeded axial landscape. Up is toward the middle, and controls follow that local up as you fly. A climb tap still makes a small adjustment; sustained climb softens near 38 km above the shell so the camera never has to cross the cylinder axis. There is no separate orbital or gravity simulation.

Near contact, the visible mesh and the flight query share a roughly 9.2 m lattice and the same triangles. At high clearance, the view can use wider terrain tiles directly below the jet; clearance and collision still use the fine surface. The departure valley opens more nearly down the axis so the normal chase shows the distance. Only the render frame follows the jet; its wrapped circumference and unbounded axial position are in double-precision metres. A separate coarse far-wall draw preserves the curve without extending the detail camera across the habitat. A 69.0 KiB backing uses the same seeded height and colour samples to cover the complete shell underneath both terrain passes; it does not participate in collision or alter the range. The far wall and the three broadest near rings send only the visible surface for clear land or water. Mixed shore triangles remain in both surfaces through detail transitions. Two workers predict nearby visual samples. While paused, jobs already started may finish, but no new terrain work is sent until you resume. In high flight the workers skip hidden fine rings and resume the next ring ahead of descent. Each stride has a fixed-size cache; the workers hold at most 120 resident tiles (about 1.41 MiB), plus two in flight. When a sample is missing, the same grid builds it directly, with a solid coarse wall at all times. Collision never depends on a worker. Terrain and water stay within a 34 km relief envelope; above it, the flight model can skip detailed contact samples without changing the flight ceiling. To compare the fallback, use `/?cylinderWorkers=off`. Without workers, more terrain must be sampled on the foreground thread, especially at 4×. The screenshots and software-rendered checks are not a hardware frame-rate guarantee. Seeded inlets can open on either side of the jet. Wetter seeds open into broad bays; warmer seeds have tighter coastlines and sandstone shelves. Rock detail follows the cliff face instead of stretching down from the top. Higher cold slopes turn slate and evergreen; dry shelves stay ochre, with soft climate boundaries. Damp rock and scree mark the edge of raised lakes. Cross-wall views retain the colours of distant peaks and water. The open axis looks warm toward the light and pale blue in the opposite direction. There is no solid cap. Daylight follows the cylinder’s local surface instead of the jet’s moving tangent. Some inland shelves have higher lakes with a solid rim. Fly over their radial water surface, not the lake bed. The far wall simplifies these lakes; water has no simulated flow.

- `/?quality=low`: render the cylinder canvas at a lower resolution and use simpler distant-wall shading, without shortening the view or changing the HUD, flight physics or near terrain. The normal mode keeps full rendering.
- `/?terrain=flat` or `/?terrain=v2`: the previous 42 world.
- `/?terrain=classic`: the original inlet.
- The existing terrain capture and biome-map developer views still inspect the flat worlds.

## Last published version

Current release: **v0.13.0** (`Systems expansion`)
Roadmap chunk: **11.045** · Previous roadmap chunk: **11.044**

Recent changes from **11.045** are archived on LEGACY. See the [preview roadmap](docs/ROADMAP.md).

## Archipelago terrain

The preserved 42 terrain is available at `/?terrain=flat`; older `/?terrain=v2` links still load it. For the original inlet, open `/?terrain=classic`.

A seed can start you on a beach, above the foothills or beside a high pass. The first six kilometres straight ahead are clear at launch height. Start climbing or turn to follow the valley before reaching the steep faces. The route is picked from the generated landscape, not cut into it. The AGL gauge shows clearance, not the height of the surrounding peaks. Water stays at sea level.

These are intentionally exaggerated mountains: the surface can rise more than 160 km above sea level in the highest regions. The camera clips at 260 km so a summit is not sliced off just because it is high. The horizontal footprint is unchanged: the last terrain ring extends about 82 km in each direction and blends to sky by 73.5 km. From extreme altitudes this is a local view, not an entire continent.

Near 1,500 m/s or 1,200 m above the ground, the two fine squares collapse into their parent rings in sequence. Only compact central patches remain. The inner 100 m keeps the 10 m triangles for contact and AGL, even at full boost; replacing them outright with 40 m terrain can move a steep slope by tens of metres. Both camera and flight queries always use the same fine surface.

The renderer reuses a fixed grid at nine scales. Heights and climate codes wrap in two shared texture pages, one for the two fast inner levels and one for the other seven. Geometry and camera coordinates rebase every 16 km; simulation coordinates stay in world metres.

## Terrain review

With Node 22.17+ on the 22.x line, run `npm ci` once. Then run:

```sh
npm run terrain:shots
```

The command starts its own loopback Vite server, captures 24 fixed views across four seeds, and shuts down. Open `artifacts/terrain/v2/contact-sheet.png` to compare them. The same folder contains the individual 960 × 540 PNGs and `poses.json` with world coordinates, angles and seeds. Generated files are ignored by Git. To revisit one frame manually on the dev server, use `/?terrainShot=3` (1–24). Shots use the ordinary terrain and water renderer, without the jet or menus, at time zero. Camera positions are absolute, not adjusted to follow terrain changes.

For the old inlet run `npm run terrain:shots -- --classic`. Its 24 captures remain in `artifacts/terrain/` and do not overwrite the new field. The older `--v2` option still captures the default field. Compare views 1, 4, 8, 10, 15, 20, 21, 22 and 23 at the same coordinates in both worlds. Nine of the old cameras would be underground in the raised field. Views 2, 7, 13 and 19 show actual starting positions for the four seeds. Views 17 and 18 inspect a rare massif above 160 km. Open `/?terrainShot=17` on the development server for the high approach.

Buildings and their rooftop collisions are off by default. To inspect the old sites, open `/?landmarks=1` in free flight or add `&landmarks=1` to a dev capture URL. This restores the mesh and the same rooftop heights for collision, camera clearance and AGL. Remove the flag and reload to return to bare terrain and water.

Linux x64 uses the pinned headless Chromium dependency. Other systems use an installed Chrome; set `CHROMIUM_PATH` to a local Chromium-compatible browser to override either choice. Software-rendered views are visual evidence, not a hardware FPS benchmark.

## Terrain diagnostics

Run `npm run terrain:shots -- --regions` for 15 additional fixed views, one per climate region, saved to `artifacts/terrain/regions/`. Open `/?survey=regions&terrainShot=14` in development to revisit the volcanic crater. The regular 24 views and gameplay stay separate.

Open `/?biomeMap=1` on the **development server** for a 200 × 200 km climate survey and a marker at the jet. Each pixel samples the dominant region in one kilometre; thin beaches may fall between samples. +Z is up, +X is left. The map recentres near the edge and regenerates on every new world. It reads the climate field, not the colour of the screen. It samples 40,000 points on redraw, so leave it off for timing runs.

In development, `/?terrainStats=1` shows cylinder terrain-update time, observed frame intervals, allocated and sampled vertices, CPU mesh buffers, and the raw shell-backing image size. The worker tile cache is listed separately and counts only resident entries. These are not driver or GPU allocation measurements. The overlay is hidden by default and absent from production builds.

For the preserved flat terrain, open `/?terrain=flat&terrainStats=1` for its separate overlay. Its terrain-update timing includes the clipmap and any enabled sites, not rendering or whole-frame time. It shows CPU vertex and index buffers, raw height-map bytes per copy, and terrain-worker activity. Nine 5 × 5 caches of 128 × 128 vertices can use up to 57 MiB including the three flat-world jobs in flight. The fallback sampler remains synchronous when workers are unavailable.

## Random World frame diagnostic

This older probe waits for 12 seconds of unsteered flight on a random world. Some elevated 4× starts reach a ridge sooner and the probe can time out. Use the fixed-seed `npm run cylinder:profile` above for this build.

Run `npm run build` and `npm run preview -- --host 127.0.0.1 --port 5204 --strictPort`. With Node 22, set `PLAYWRIGHT_PATH` to an external playwright-core index.mjs and `CHROMIUM_PATH` to the corresponding Chromium executable. Neither dependency is bundled with the game.

```sh
node scripts/inlet-profile.mjs 3 /tmp/early.json
node scripts/inlet-profile.mjs 65 /tmp/settled.json
INLET_TRACE=1 node scripts/inlet-profile.mjs 65
```

Each run opens a new software-rendered browser at 800 × 500 with a 0.8 device scale. It waits at least the specified number of drawn menu frames, presses Enter and flies straight for 12 game seconds in chase view. Compare the same path across fresh launches. The trace option profiles the stationary menu and adds overhead. Keep it separate from ordinary samples.

The flight summary skips ten initial flight frames for continuity with the original measurement. The late sample starts at four game seconds. JSON retains all complete intervals including startup. Times are milliseconds. Compare animation timestamps with actual callback gaps (`idle`). The latter include browser scheduling. CPU callback and WebGL submission timings exclude asynchronous rendering. These are software diagnostics, not estimates of hardware frame rates.
