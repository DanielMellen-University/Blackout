# Blackout cylinder landscape

The 96 km-diameter habitat uses the same terrain for wildlife-free scenery, the flight contact mesh, water and altitude. The landscape is sampled on demand on a cylinder chart in metres. The circumference wraps; the axial coordinate does not repeat or stop.

## What the terrain generator does

- Seven unequal watersheds are the scaffolding, not flat tiles. Signed periodic fields bend their waterways and mountain divides through one continuous chart. The channels have different widths, floors and intermittent wet reaches. The departure valley follows the starting heading, then opens into the regional geography.
- Regional uplift creates connected alpine divides and lower, eroded uplands. Resolvable foothill shelves, low river fans and raised dry benches break up the sides. Branching tributaries cut into the mountain flanks; their influence fades before reach boundaries and at the divide.
- A connected wet reach is at the shared sea datum. Higher tarns use an enclosed water level with a solid rim; they are not projected onto the sea. The shore's incline is continuous across the wet line. This is a landform and static-water model, not a simulation of river flow or erosion over time.

The terrain worker, near meshes and distance meshes all use the same seeded samples. The existing radial chord interpolation remains authoritative for aircraft contact and AGL. Climate sampling, controls, cylinder radius, cruise/nitro and cameras are unchanged by this generator.

## Review routes

Open the default cylinder mode with numeric seeds 616 (coast), 43819 (dry valley), and 2450242805 (highland loop). Starting positions match the standard route, but numeric seeds on this prototype use its new terrain, so old low-level flight routes need to be rechecked. The standard launch, rapid restart, copy link and flat-world fallback are still handled by the existing game.

The terrain regression suite includes periodic sampling, contact-mesh agreement, wet-line accuracy, traversable bays and passes, broad inland shelves, and sustained 3,000/5,000 m/s departures. Recorded screenshots and cloud software timing are comparisons, not real-hardware FPS claims.
