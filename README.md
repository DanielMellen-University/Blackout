# Blackout · Copper Narrows

Select **Free flight** on the opening panel or open `/?flight` to explore Silver Inlet. A and D turn the jet. Release to hold the new heading. Press Esc and choose **Main menu** to change flights. Press H in a menu for **How to play**. Use Tab to move between controls and Enter to activate the focused choice.

This standalone preview starts in the air above a canyon. Cross all eight gold rings in order. The pale ring shows the following gate. Missing a gate or hitting the surface ends the attempt.

Use Node 22 and run `npm ci`, then `npm run dev -- --port 5204`. Open the root URL printed by Vite. For a production preview, run `npm run build` and `npm run preview -- --port 5204`. Use `npm test` for the active tests and `npm run typecheck` for the game.

| Keys | Action |
| --- | --- |
| Enter / Esc / R | Fly or resume / pause / retry |
| A / D | Steer left / right |
| W / S | Climb / dive |
| Q / E | Roll |
| Left Shift / Space | Hold to boost / brake |
| C | Cycle chase, orbit and cockpit |
| Middle drag / wheel | Look around / zoom in external views |

The course, flight model and presentation live in `rebuild/`. Shared camera code is under `src/`. The original game and its documentation remain on the LEGACY branch.

## Last published version

Current release: **v0.13.0** (`Systems expansion`)
Roadmap chunk: **11.045** · Previous roadmap chunk: **11.044**

Recent changes from **11.045** are archived on LEGACY. See the [preview roadmap](docs/ROADMAP.md).

## Silver Inlet frame diagnostic

Run `npm run build` and `npm run preview -- --host 127.0.0.1 --port 5204 --strictPort`. With Node 22, set `PLAYWRIGHT_PATH` to an external playwright-core index.mjs and `CHROMIUM_PATH` to the corresponding Chromium executable. Neither dependency is bundled with the game.

```sh
node scripts/inlet-profile.mjs 3 /tmp/early.json
node scripts/inlet-profile.mjs 65 /tmp/settled.json
INLET_TRACE=1 node scripts/inlet-profile.mjs 65
```

Each run opens a new software-rendered browser at 800 × 500 with a 0.8 device scale. It waits at least the specified number of drawn menu frames, presses Enter and flies straight for 12 game seconds in chase view. Compare the same path across fresh launches. The trace option profiles the stationary menu and adds overhead. Keep it separate from ordinary samples.

The flight summary skips ten initial flight frames for continuity with the original measurement. The late sample starts at four game seconds. JSON retains all complete intervals including startup. Times are milliseconds. Compare animation timestamps with actual callback gaps (`idle`). The latter include browser scheduling. CPU callback and WebGL submission timings exclude asynchronous rendering. These are software diagnostics, not estimates of hardware frame rates.
