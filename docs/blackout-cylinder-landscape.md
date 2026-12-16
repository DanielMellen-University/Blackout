# Flying the infinite habitat

Press Enter to launch. The first stretch gives you about five seconds at cruise to read the terrain. AGL measures clearance above the land or water directly below the jet. The next ridge may be much higher.

## Two routes

**Low through the gorge** — Open `/?seed=73`. Stay at cruise. After about four seconds, hold D for roughly 0.7 seconds. Release, then hold A for about 1.4 seconds as the pass swings left. The first spur blocks straight flight after about 6.7 seconds. Start your turns earlier under boost.

**Through the neck** — Open `/?seed=34`. Hold Shift and climb with W for 1.2 seconds. Coast upward for another six seconds, then tap S for about 1.2 seconds to level out. Keep boosting to see the 37 km bend and the next 1,466 km chamber.

Reload the seed link to try the same run again. Restart, R and Fly again generate fresh worlds. Old builds can produce different terrain from the same number.

## Reading the terrain

The main gorge weaves around paired ridges. Cross a saddle to reach a second drainage. The three bright longitudinal strips are solid skylight decks. They follow the twist of the cylinder and can help you judge the direction of a bend.

| Region | Terrain |
| --- | --- |
| Glacier | Snowfields and high ice divides |
| Fjord | Long flooded cuts and narrow headlands |
| Highland | Folded ridges with sloping passes |
| Karst | Limestone spires and wet valleys |
| Prairie | Open rolling ground |
| Basalt | Volcanic rims and sunken bowls |
| Canyon | Stepped sandstone benches |
| Salt pan | Pale flats with raised margins |
| Dunes | Asymmetric wind-shaped ridges |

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
