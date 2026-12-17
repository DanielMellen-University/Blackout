# Blackout · Random World

[Play Blackout on GitHub Pages](https://danielmellen-university.github.io/Blackout/)

Choose **Free flight · Random World** and press Enter to fly inside a procedurally generated O’Neill cylinder. A and D turn the jet. Turn, pitch and roll ease to a stop when released. Short taps make smaller corrections. Shallow banks begin leveling after three seconds without steering or rolling. Press Esc to pause or resume. Use Main menu to leave a flight. Choose Customize to change your paint. New players start with Random Pattern and the Random color option. Each random choice changes independently at launch or restart and stays the same on resume. Equip saves your choices. Drag with any mouse button to rotate the preview. The previous /?flight link still works.

One world unit is one metre. The fictional jet measures 15.7 m from nose to tail, excluding the exhaust. Speed is in metres per second (m/s). Altitude (AGL) measures outward from the jet’s centre to the surface directly below it on the inner wall, including the surface of the sea rather than the seabed.

In the live habitat the jet cruises at an indicated 3,000 m/s and travels 72 km across the terrain each second. The simulation scales travel by 24. A full five-second boost takes a level jet past 240 km/s across the ground. Nitro has no speed cap. Release Shift to coast and allow 20 seconds for a full recharge. The 11,000 mark is the end of the dial.

Gravity pulls toward the local wall, even in bends. Level cruise sinks gradually near the wall and barely drifts near the axis. Hard banks, inverted flight and heavy braking cost more altitude. Tap W to recover.

Fly the white grid tunnels manually. Gravity and automatic leveling switch off, so line up before the mouth and correct any drift yourself. Boost, brake and steering stay available throughout. Gravity eases back in after the exit.

Chase follows about a quarter of the lean from A/D turns. Q/E still rolls the entire view. Press C for orbit if you prefer a level horizon. Orbit eases around the jet when you fly through vertical. Legacy comparison worlds keep their previous motion.

The gorge forks around ridges and rejoins further along the wall. Follow the water or climb over the saddle.

Every normal launch and restart, including R and Fly again after impact, generates a fresh world. Resuming a paused flight or switching cameras keeps the current world. Cross the ridges to find plains, dunes, glaciers and sandstone country. The ground continues generating as you fly.

The pause and impact screens show the cylinder world number. To revisit one, open `/?seed=43819` and press Launch once. The menu previews that same world before takeoff. R, Restart and Fly again still create a fresh random world; the link selects only the first Launch and never changes the default.

Use Node 22 and run `npm ci`, then `npm run dev -- --port 5204`. Open the root URL printed by Vite. For a production preview, run `npm run build` and `npm run preview -- --port 5204`. Use `npm test` for the active tests and `npm run typecheck` for the game.

| Keys | Action |
| --- | --- |
| Enter / Esc / R | Fly or resume / pause / restart in a new world |
| A / D | Steer left / right |
| W / S | Climb / dive |
| Q / E | Roll |
| Left Shift / Space | Boost / brake |
| C | Cycle chase, orbit and cockpit |
| M | Toggle optional engine and wind sound |
| Middle drag / wheel | Look around / zoom in external views |

A paused flight or impact screen does not keep requesting graphics frames. With the browser or OS set to reduce motion, the main menu also rests between input and resize events; Customize keeps its live aircraft preview. The menu rests whenever the window loses focus and animates again when you come back. If the browser temporarily loses graphics, flight pauses so you can resume the same world and position after it recovers.

Sound starts off. Toggle it with M or in How to play. The game remembers your choice on this browser and fades sound out on pause or impact.

In the cylinder, How to play also lets you lower Screen detail without changing view distance, resetting your flight or reloading. The normal menu remembers the setting; the optional `/?quality=low` link still lowers resolution and disables anti-aliasing at launch.

The world, flight model and presentation live in `rebuild/`. Shared camera code is under `src/`. The original game and its documentation remain on the LEGACY branch.

## The cylinder

The cylinder wraps around its circumference and continues indefinitely along its axis. Chambers range from 120 to nearly 1,500 km in diameter. Their twisting connectors narrow to 30–120 km across. Try `/?seed=34` for a 37 km neck followed by a 1,466 km chamber. Long natural chambers carry continuous terrain under soft daylight. White grid connectors have zero gravity and no steering or leveling assistance. Carry your entry path through them and watch for gravity returning beyond the grid.

Climbing toward the axis gives you a view of the full cylinder. Keep an eye on clearance as the walls close in again.

See the [flight guide](docs/blackout-cylinder-landscape.md) for nine terrain regions, other seed links and three repeatable routes. Use `npm run habitat:shots` to capture them in headless Chromium. The screenshots and flight data go to `artifacts/terrain/habitat/`.

Run `npm run cylinder:profile` to compare Standard and Reduced screen detail. It uses software rendering by default. Use `npm run cylinder:profile -- --hardware` with installed Chrome for a local hardware check. Results are in `artifacts/terrain/cylinder-profile/results.json`.

### Earlier worlds

- `/?landscape=previous` loads the earlier variable cylinder.
- `/?terrain=constant` opens the fixed 96 km cylinder.
- `/?terrain=flat` and `/?terrain=v2` open the preserved archipelago.
- `/?terrain=classic` opens the original inlet.

## Last published version

Current release: **v0.16.0** (`High-speed flight`)
Roadmap chunk: **11.048** · Previous roadmap chunk: **11.047**

Recent changes from **11.048** are in the [changelog](CHANGELOG.md) and [roadmap](docs/ROADMAP.md).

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

Run `npm run build` and `npm run preview -- --host 127.0.0.1 --port 5204 --strictPort`. With Node 22, set `PLAYWRIGHT_PATH` to an external playwright-core index.mjs and `CHROMIUM_PATH` to the corresponding Chromium executable. Neither dependency is bundled with the game.

```sh
node scripts/inlet-profile.mjs 3 /tmp/early.json
node scripts/inlet-profile.mjs 65 /tmp/settled.json
INLET_TRACE=1 node scripts/inlet-profile.mjs 65
```

Each run opens a new software-rendered browser at 800 × 500 with a 0.8 device scale. It waits at least the specified number of drawn menu frames, presses Enter and flies straight for 12 game seconds in chase view. Compare the same path across fresh launches. The trace option profiles the stationary menu and adds overhead. Keep it separate from ordinary samples.

The flight summary skips ten initial flight frames for continuity with the original measurement. The late sample starts at four game seconds. JSON retains all complete intervals including startup. Times are milliseconds. Compare animation timestamps with actual callback gaps (`idle`). The latter include browser scheduling. CPU callback and WebGL submission timings exclude asynchronous rendering. These are software diagnostics, not estimates of hardware frame rates.
