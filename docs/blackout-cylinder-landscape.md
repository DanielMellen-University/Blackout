# Flying the infinite habitat

Press Enter to launch. The first stretch gives you about five seconds at cruise to read the terrain. AGL measures clearance above the land or water directly below the jet. The next ridge may be much higher.

## Three routes

**Low through the gorge** — Open `/?seed=73`. Stay at cruise. After about four seconds, hold D for roughly 0.7 seconds. Coast for about 1.7 seconds, then hold A for about 1.4 seconds as the pass swings left. The first spur blocks straight flight after about seven seconds. Start your turns earlier under boost.

**High over the saddle** — On the same `/?seed=73` launch, tap W for a quarter second. At about 1.8 seconds, steer left with A for 0.7 seconds. Coast until about five seconds after launch, then hold D for 1.3 seconds. Tap S for a quarter second to level out. About 1.5 seconds later, hold A for 0.7 seconds to straighten out. Missing the initial climb puts you into the ridge.

**Through the neck** — Open `/?seed=34`. Hold Shift and climb with W for 1.2 seconds. Coast upward for another six seconds, then tap S for about 1.2 seconds to level out. Keep boosting to see the 37 km bend and the next 1,466 km chamber.

Reload the seed link to try the same run again. Restart, R and Fly again generate fresh worlds. Old builds can produce different terrain from the same number.

## Reading the terrain

The main gorge weaves around paired ridges. In wide chambers the valley splits and rejoins. Some branches rise over saddles, others drop into flooded channels. They fade out at narrow necks. The three bright longitudinal strips are solid skylight decks. They follow the twist of the cylinder and can help you judge the direction of a bend.

| Region | Terrain | Launch seed |
| --- | --- | --- |
| Glacier | U-shaped troughs and fractured ice divides | 14 |
| Fjord | Intersecting flooded cuts and narrow headlands | 37 |
| Highland | Folded ridges with sloping passes | 4 |
| Karst | Clusters of limestone needles above wet valleys | 73 |
| Prairie | Open rolling ground | 48 |
| Basalt | Volcanic rims, radial channels and sunken bowls | 19 |
| Canyon | Slot canyons through stepped sandstone benches | 20 |
| Salt pan | Pale flats with raised margins | 41 |
| Dunes | Asymmetric wind-shaped ridges | 28 |

Impact basins interrupt the ground in wider chambers. Look for a central peak inside a circular rim.

## How the world streams

The shell wraps around the jet and streams in both axial directions. Necks span 30–120 km across and appear 1,600–3,040 km apart. Seeded bends change the heading by 57–88° and rotate the skylights through each turn. The largest chambers reach nearly 1,500 km in diameter. The terrain rotates around that curved axis. Climbing takes you inward, with 8.5 km reserved around the axis.

The renderer and contact solver share the same joined shoreline triangles. The worker prepares terrain in advance and the same builder runs locally on a miss. The five detailed tiles follow the aircraft, with a two-second lookahead and shared rims that work at either resolution. The default world starts with 19 tiles and can retain two more while crossing boundaries. Atmospheric haze reaches full opacity at 1,180 km. The renderer skips geometry beyond that distance.

## Reproduce the checks

With Node 22 and the dependencies installed, run the following commands separately.

```sh
npm run build
npm test -- tests/cylinderTube --maxWorkers=1 --testTimeout=30000
npm run habitat:shots
npm run cylinder:profile
```

The screenshot replay uses normal controls on the production build. It skips graphics submissions between captures and saves the rendered frames and route data in `artifacts/terrain/habitat/`. The separate profiler records browser frame intervals, callback time and triangles submitted. Its default software renderer cannot predict hardware frame rates.
