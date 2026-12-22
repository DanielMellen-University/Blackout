# Repository work rules

## UI lock

- Blackout is PC-only. Keep keyboard and mouse controls. Do not add mobile layouts or touch controls unless the user explicitly asks.

- The player-facing UI is final. All agents must leave it unchanged unless the user explicitly requests a specific UI change. This includes menus, controls, HUD, copy, branding, layout, styling and behavior at every screen size. General requests for fixes, polish or gameplay changes do not lift this lock. Limit any authorized UI edit to the requested change.

## Paused systems - explicit user decision

- Vegetation development is paused. Trees, rocks, bushes, grass props, foliage shaders, and their terrain-streaming infrastructure have been removed. Do not restore, replace, optimize, or develop this system unless the user explicitly asks to resume it. General requests to improve the game or complete the roadmap do not lift this pause.
- Blackout/redout mechanics, screen veils, transition banners, and associated G-load tones are removed. Do not reintroduce them without an explicit user request. Preserve the aircraft's load-factor telemetry, G readout, scoring, and flight physics.
- Keep these exclusions in the roadmap and do not list the removed systems as shipped features or future work. Terrain biomes, ground color/relief, settlements, weather, and water are separate systems and remain in scope.
- The entire flight-warning strip is removed: stall, go-around, flare, gear, obstacle, fuel, overspeed, pull-up, and low-altitude alerts, along with its alert tones, evaluator/probes, and styling. Do not reintroduce this category without an explicit user request. Preserve instruments, altitude telemetry, flight physics, terrain/obstacle collision detection, and ordinary navigation/glide guidance.

- Keep prototypes, tests, debug and dev-only features out of player-facing UI; testing access must use a dev-only URL param or flag that is off by default.

## Locked decisions - explicit user decisions (Oct 24 2026)

- Camera views are final as of 11.009. Third person follows Q/E roll rigidly like first person, every switch opens behind and a bit above the jet, and the middle view distance is 14. Do not change camera views, framing, smoothing or defaults without an explicit user request. Since 11.027 (Daniel, Oct 28) orbit follows the jet's heading with no lag and stays directly behind; chase is rigid at every zoom.
- The current flight model has unlimited nitro duration with no meter or recharge. Normal top speed is 300 m/s and boosted top speed is 500 m/s on the apparent HUD scale. Speed decays toward cruise after release.
- Gates are 50% larger (GATE_SIZE_SCALE 1.5 for ring, tube and trigger radius). Keep visual and trigger sizes scaled together.
- The featured top row is exactly Free flight, Training orbit and Daily challenge. Do not touch UI unless the user asks.
- LOCKED by Daniel Oct 28 2026: do not add/remove/rename/reorder featured cards unless Daniel explicitly asks. The Flight Plan top row shows only Free flight, Training orbit and Daily challenge, in that order (FEATURED_MISSION_IDS in src/ui/MissionPickerLayout.ts, guarded by tests/missionPickerLayout.test.ts). Other missions such as Contour circuit and Weather approach stay in the course grid.
- No landings anywhere (Oct 24 2026). No mission, mode, run, contract or medal may require or score a landing. Runs finish in the air. Existing landing code is being removed in approved steps; do not add new landing requirements.
- Mission overhaul direction is A+C (Oct 24 2026): 8 to 20 gates, 0.8 to 2.5 km apart, routed through valleys and over ridges with real height changes, plus scored flying (bonuses for flying low, close to terrain and carrying speed). This replaces the Oct 22 rule of 15 to 100 gates. Work it only in approved daily slices; see docs/gameplay/mission-overhaul.md.
- Every new feature, mission type or roadmap item needs the user's approval first. Fixes to shipped features within approved scope are fine.

## How to work

- Small fixes are small: find the cause, make the smallest change, run only the targeted tests, push. No full suites or frame-metric runs for a quick fix.
- Ship one change at a time, in the order asked. One commit per fix, pushed as soon as it passes. Do not batch several fixes into one push or run them in parallel.
- Keep commit messages short and clear: one plain line saying what changed.
- Bigger work, especially 3D modelling and terrain shaping, goes through Codex at high reasoning effort. Codex runs must render headless, take screenshots and view them before shipping, and report the screenshot paths. Quick fixes are done directly, not through Codex.
- Never use port 5173 for checks or previews. The user's own dev server runs there from this repo; do not stop it.

## Verification and delivery

- Preserve unrelated local changes. Pull `origin/main` before each work session.
- Test affected behavior before pushing. Feature batches also run the production build; quick fixes run targeted tests only.
- Keep Version, README, ROADMAP, and CHANGELOG release metadata synchronized.
