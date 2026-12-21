# Blackout

[Play Blackout in your browser](https://danielmellen-university.github.io/Blackout/)

Fly a jet along the inside of an endless, twisting cylinder. Follow a river between ridges, thread an island gap or climb toward the axis to see the next bend. Six sizes of natural chamber run from Tiny to Massive. Adjacent chambers can differ by one size, with room to steer as their walls widen or narrow. Straight sections alternate with sweeping, sometimes steep bends.

Each zone has several large regions of a shared climate. Island chains, river plains, dunes, mesas and mountain ranges change the actual shape of the flight route, not only its color. Big chambers support wider and taller ranges, with open saddles and space to fly over or around them.

Choose **Launch flight** or press Enter. Try [world 13](https://danielmellen-university.github.io/Blackout/?seed=13) for a Tiny launch zone. The same seed reproduces the same zone sequence and landscape for this generation. Reload a link to repeat the route. Restart generates a new world.

## Flying

| Control | Action |
| --- | --- |
| A / D | Turn left or right |
| W / S | Pitch up or down |
| Q / E | Roll |
| Left Shift | Hold for nitro |
| Space | Brake |
| C | Switch camera |
| Middle drag / wheel | Look around / zoom outside |
| Esc / R | Pause or resume / restart |
| M | Toggle sound |

The jet holds its heading and attitude in space after your inputs settle. It does not turn with the cylinder. Steer through bends and transfer galleries by hand. You can fly across the centre without turning or slowing. There is no gravity, auto-level, auto-steering, or automatic braking.

Speed and AGL share a fixed display scale based on apparent movement in chase view. In a one-second sample on seed 1, a fixed land point moved 282.17 pixels and the projected jet measured 129.41 pixels nose to tail. Counting each projected jet length as 16 game metres gives about 35 m/s at cruise and 52 m/s at full boost. The dial applies that scale to the 3D path travelled per real second, even when the camera changes. These game metres differ from physical distances in the terrain mesh. On slower frames the simulation advances at most 80 ms per frame, so the dial shows less distance travelled per real second. Hold Left Shift for up to five seconds of boost; the jet keeps its speed when you let go. Hold Space to slow down. A full nitro recharge takes 20 seconds. AGL measures straight down to the land or water beneath the jet (toward the wall in the cylinder), not to the closest visible ridge. The chase camera stays close to the jet even when mountains are hundreds of kilometres away.

Use **Customize** to change the pattern and colors. Random choices stay fixed for the flight. **How to play** includes a lower screen detail setting.

## Run locally

Install Node.js 22, then run these commands in the repository root.

```sh
npm ci
npm run dev -- --port 5204
```

Open http://localhost:5204/. The older terrain and shape flags are local development diagnostics; previously shared public URLs still load their seed in the current cylinder. For a production preview, run `npm run build` followed by `npm run preview -- --port 5204`.

Run `npm test` for the test suite and `npm run cylinder:smoke` for the production browser checks. [Flight routes and capture instructions](docs/blackout-cylinder-landscape.md) include repeatable examples.

Run `node scripts/flight-ruler.mjs` to check the flight instruments in Chromium. The script builds a temporary production bundle with test access and saves screenshots and measurements in `artifacts/terrain/ruler/`.

## Release

Current release: **v0.16.0** (`High-speed flight`)
Roadmap chunk: **11.048** · Previous roadmap chunk: **11.047**

Recent changes from **11.048** are in the [changelog](CHANGELOG.md) and [roadmap](docs/ROADMAP.md).
