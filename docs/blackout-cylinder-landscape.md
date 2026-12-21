# Flying the infinite habitat

Press Enter to launch. The jet accelerates from launch. Brake early for tight bends and release boost before entering a narrow passage. AGL measures clearance above the land or water directly below the jet. The next ridge may be much higher.

## Three ways to fly

**Island gaps** — Open `/?seed=13`. Low passes take you between the landforms. Climb to see openings that a nearer headland hides.

**A wider view** — Open `/?seed=8` for a Massive zone. You can explore from the middle or follow the glacier into the later highland regions. As a bend approaches, climbing early makes it easier to read the shape of the next slope.

**Through a transfer gallery** — As you near the end of a zone, look for the darker wall supports and the natural terrain visible beyond. Keep the open core ahead while you pick a route higher or lower; the jet never follows the corridor for you.

Reload the same seed to repeat the map. Restart, R and Fly again generate fresh worlds. Old builds can produce different terrain from the same number.

## Reading the terrain

The departure valley gives new pilots a clear first leg. Look past the first bank for a side passage: depending on the climate it may follow meltwater, run beside a headland, or cut a lower line through rock. The main valley stays open if you prefer to fly on or climb to get your bearings. Both routes blend back into the surrounding terrain.

Each zone picks a climate such as rain coast, river country or deep desert. Three large provinces within that climate blend into one another without a ring-shaped seam. Terrain size tracks the actual chamber width. Narrow wet sections favor islands and fjords; wider sections leave space for broad mountain ranges, low valleys, volcanic rims or sandstone plateaus.

| What you see | Where to look |
| --- | --- |
| Wet coast | Follow flooded gaps between headlands; the highest apron is not necessarily the shortest route. |
| Rolling country | Wide grass shelves rise on one flank and open back into low fields. Look for the gradual slope before climbing or follow the lower drainage. |
| Large mountains | The main range has a sloping foot, a broad crest and lower gaps. From high above the terrain, plan whether to climb or go around. |
| Volcanic plateau | Dark basalt rims can open into a sunken basin on one side. Higher ground keeps its snow caps; where the rim ends, a low route can follow the old apron. |
| Dry country | Follow a winding wash along a tilted mesa, pick the flats of a salt basin or bank between the broad ends of crescent dune fields. |

The wider glacial chambers have broad outwash fans beside deeper troughs. Highland ranges lean into one flank rather than repeating the same escarpment, and wetter limestone country alternates open shelves and clusters of towers. The tighter chambers keep smaller features and more open gaps. The wider landforms build up after transfer galleries, leaving the established low approaches open.

Some provinces have a larger landmark with two routes through it: a fjord around a long peninsula, a broad ridge with two saddles, or a mesa bowl with two channels. Look for the fork before descending. A higher approach lets you choose the more open side, and some zones deliberately keep long quiet stretches.

Beyond the launch fork, look for changes in the shape of the land rather than a fixed path. A staggered island chain gives you gaps to weave through; a long asymmetric ridge has one clear low saddle; a shelf climbs on one flank and opens into lower ground on the other. Broad bays and quiet basins give you time to look through the next turn. At some curves the higher outer shoulder is visible before the turn becomes sharp.

In some wide rain-coast sections, a linked estuary opens from a narrow inlet into a wide bay with a high shore on one side. River country can have a lower passage that bends across the valley before spreading out. Both have a high approach for spotting the lower line. Neither repeats through every zone; the other stretches may remain open or quiet.

Rare long open-water sites still have clear passages. Transfer galleries join the natural zones: a ribbed viaduct, a banked crescent or twin bays. Their supports grow from the wall rather than hanging across the flight path. The transition keeps slopes and shoreline detail instead of flattening everything into a white grid. Look for the broad lower shoulder opposite the high bank and for natural terrain beyond the exit.

## How the world streams

The shell wraps around the jet and streams in both axial directions. Six width bands define the natural zones: Tiny 240–360 km, Small 480–720 km, Medium 720–960 km, Large 960–1,440 km, Extra large 1,440–1,920 km, and Massive 1,920–2,880 km. A zone can narrow or widen gradually and can only meet the same or neighboring size band. Some zones are straight, some turn, and the sharpest curves approach a 70° change from the original heading. The terrain rotates around the axis; the aircraft does not, and you can steer through the centre.

The renderer and contact solver share the same joined shoreline triangles. The worker prepares terrain in advance and the same builder runs locally on a miss. The highest resolution covers 15 tiles around the flight path, with one extra tile allowed during a handoff. The renderer keeps 69 terrain tiles plus up to two boundary tiles. Detailed scenery blends into the distant shell from 3,270,000 to 4,620,000 world units and cuts off at 4,680,000. These distances use internal terrain coordinates. The HUD has its own display scale.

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
