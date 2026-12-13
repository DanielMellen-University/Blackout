# Blackout · Copper Narrows

Select **Free flight** on the opening panel or open `/?flight` to explore Silver Inlet. A and D turn the jet. Release to hold the new heading. Use the Copper Narrows link on the pause panel to return.

This standalone preview starts in the air above a canyon. Cross all eight gold rings in order. The pale ring shows the following gate. Missing a gate or hitting the surface ends the attempt.

Use Node 22 and run `npm ci`, then `npm run dev -- --port 5204`. Open the root URL printed by Vite. For a production preview, run `npm run build` and `npm run preview -- --port 5204`. Use `npm test` for the active tests and `npm run typecheck` for the game.

| Keys | Action |
| --- | --- |
| Enter / Esc / R | Fly or resume / pause / retry |
| A / D | Steer left / right |
| W / S | Climb / dive |
| Q / E | Roll |
| Left Shift / Space | Accelerate / brake |
| C | Cycle chase, orbit and cockpit |
| Middle drag / wheel | Look around / zoom in external views |

The course, flight model and presentation live in `rebuild/`. Shared camera code is under `src/`. The original game and its documentation remain on the LEGACY branch.

## Last published version

Current release: **v0.13.0** (`Systems expansion`)
Roadmap chunk: **11.045** · Previous roadmap chunk: **11.044**

Recent changes from **11.045** are archived on LEGACY. See the [preview roadmap](docs/ROADMAP.md).
