# Flying the infinite habitat

Press Enter to launch. The first stretch gives you about two seconds at cruise to read the terrain. AGL measures clearance above the land or water directly below the jet. The next ridge may be much higher.

## Three routes

**Low through the gorge** — Open `/?seed=73`. At cruise, wait 0.8 seconds, steer right with D for 0.24 seconds, coast for 0.32 seconds and hold A for 0.24 seconds.

**High over the saddle** — On the same world, hold W for 0.24 seconds at launch. Coast for 0.56 seconds and hold S for 0.24 seconds to level out.

**Through the neck** — Open `/?seed=34`. Hold Shift and climb with W for 0.4 seconds. Coast upward for another 2.24 seconds, then tap S for 0.32 seconds. Release Shift at five seconds. Landmarks and traversal times change when new terrain releases regenerate this seed.

Reload the seed link to try the same run again. Restart, R and Fly again generate fresh worlds. Old builds can produce different terrain from the same number.

## Reading the terrain

The main gorge weaves around paired ridges. In wide chambers the valley splits and rejoins. Some branches rise over saddles, others drop into flooded channels. They fade out at narrow necks. Look up at the ridges on the far wall to see where the chamber turns. White panels with a black grid mark a connector. You control the bank and heading on both sides of the opening. Gravity stays off throughout.

| Region | Terrain | Launch seed |
| --- | --- | --- |
| Glacier | U-shaped troughs and fractured ice divides | 64 |
| Fjord | Intersecting flooded cuts and narrow headlands | 30 |
| Highland | Folded ridges with sloping passes | 4 |
| Karst | Clusters of limestone needles above wet valleys | 73 |
| Prairie | Open rolling ground | 3 |
| Basalt | Volcanic rims, radial channels and sunken bowls | 6 |
| Canyon | Slot canyons through stepped sandstone benches | 1 |
| Salt pan | Pale flats with raised margins | 88 |
| Dunes | Asymmetric wind-shaped ridges | 18 |

For a narrow archipelago, use the neck flight inputs on seed 9 and keep flying for about 18 seconds from launch. Seed 12 has a long ocean crossing beyond the first grid. The ocean replay includes cruise, boost and braking approaches.

Impact basins interrupt the ground in wider chambers. Look for a central peak inside a circular rim.

## How the world streams

The shell wraps around the jet and streams in both axial directions. Six width bands define the natural zones: Tiny 240–360 km, Small 480–720 km, Medium 720–960 km, Large 960–1,440 km, Extra large 1,440–1,920 km, and Massive 1,920–2,880 km. A zone can narrow or widen gradually and can only meet the same or neighboring size band. Some zones are straight, some turn, and the sharpest curves approach a 70° change from the original heading. The terrain rotates around the axis; the aircraft does not, and you can steer through the centre.

The renderer and contact solver share the same joined shoreline triangles. The worker prepares terrain in advance and the same builder runs locally on a miss. The five detailed tiles follow the aircraft, with a two-second lookahead and shared rims that work at either resolution. The default world starts with 19 tiles and can retain two more while crossing boundaries. Atmospheric haze reaches full opacity at 1,560 km. The renderer skips geometry beyond that distance.

## Reproduce the checks

With Node 22 and the dependencies installed, run the following commands separately.

```sh
npm run build
npm test -- tests/cylinderTube --maxWorkers=1 --testTimeout=30000
npm run habitat:shots
npm run habitat:shots -- --ocean
npm run habitat:shots -- --ocean --low
npm run cylinder:profile
```

The screenshot replay uses normal controls on the production build. It skips graphics submissions between captures and saves the rendered frames and route data in `artifacts/terrain/habitat/`. The separate profiler records browser frame intervals, callback time and triangles submitted. Its default software renderer cannot predict hardware frame rates.
