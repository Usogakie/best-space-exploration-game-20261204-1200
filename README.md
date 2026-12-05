# SLINGSHOT THE VEIL

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Usogakie/best-space-exploration-game-20261204-1200/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Usogakie/best-space-exploration-game-20261204-1200/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

**Chain gravity slingshots across 18 worlds, 8 anomalies, 15 feats — outrun the storm as pilot Ilya Voss.**

Pilot Ilya Voss flies the survey ship Kestrel through the Veil Nebula. A named storm front — the Veil Storm — is sweeping the nebula and will swallow it in **12 minutes**. Ilya must chart **18 named worlds** and recover the lost survey ship Meridian's log before the storm arrives. Fuel is too scarce to thrust the whole way: the only way to cross the Veil in time is to **chain gravity slingshots around the worlds themselves**.

## The one mechanic: gravity slingshot

Every world has a visible **gravity ring** showing its pull radius. Fly into a ring at speed and the ship slingshots around the world: a big speed boost along a **curved glowing trajectory** that bends around the planet. Entry angle matters:

- **PERFECT** — max boost + bonus crystal + a feat
- **GOOD** — a solid boost
- **WIDE** — little boost, wasted time

Slingshots are the only way to reach the far worlds in time — thrusting the whole way burns too much fuel. So the **route is the mechanic**: every leg is a choice of which world to slingshot around next. Surveying a world reveals its **gravity strength** (a number) and what it holds, which changes the next move: a strong-gravity world becomes the next slingshot anchor; a weak one is skipped. Far worlds hold more salvage and more crystal, and the Meridian's log fragments are out at the edge.

## Win condition

Recover **250 salvage**, scan all **8 anomalies**, find all **6 Meridian log fragments**, then fly home to **Kestrel Home** before the 12-minute storm timer ends. Refuel at the 3 stations: Kestrel Home, Glacier Tarn, Nimbus Reach.

## Controls

| Input | Action |
|---|---|
| WASD / arrow keys | Thrust |
| SPACE | Brake |
| E | Scan ping — reveals a world's gravity strength + contents within range |
| Click | Set an autopilot waypoint |

## Content

- **18 named worlds** — lava Emberfall, frozen Glacier Tarn, gas giant Stormgate, derelict freighter Meridian's Rest, crystal Cinder Spire, ocean Pelagia, desert Kharuun, jungle Verdant Maw, ice moon Halcyon, volcanic Ashen Choir, ringed Aurelia, storm-wracked Tempest, hollow Lumen Deep, tidally-locked Janus, fungal Mycelia, metallic Ferrum, cloud-city Nimbus Reach, dead-star Beacon Prime — each with its own colour, terrain and one-line flavour identity.
- **8 anomalies** — Whisper Signal, Glass Monolith, Dead Star Beacon, The Hollow Note, Mirror Tide, The Patient Eye, Choir Static, The Last Door — each gives crystal when scanned.
- **15 crew feats** — First Slingshot, Perfect Chain (3 perfect slingshots in a row), Storm Runner, Meridian's Heir (all log fragments), and more.
- **Live minimap, Discovery Log** (every first visit writes a flavour line), **final score with full expedition stats**, synthesized WebAudio (thrust rumble, slingshot whoosh, scan ping, discovery chime, storm warning).

## Play locally

```sh
node serve.ts
# open http://localhost:8080
```

## Screenshot modes (deterministic, seeded)

```
http://localhost:8080/?shot=start&seed=1   # title screen
http://localhost:8080/?shot=play&seed=1    # mid-slingshot around Stormgate (cover)
http://localhost:8080/?shot=survey&seed=1  # scan ping revealing a world
http://localhost:8080/?shot=storm&seed=1   # storm closing in, racing home
http://localhost:8080/?shot=end&seed=1     # end screen with final score
```

## Structure

All art is drawn on canvas and all audio is synthesized with WebAudio — no network, no build step, no dependencies. Plain ES modules under `game/src/`, one clear job per file:

| File | Job |
|---|---|
| `game/src/config.js` | Constants: world list, timers, tuning numbers |
| `game/src/gravity.js` | Gravity wells, pull computation, slingshot detection + grading |
| `game/src/slingshot.js` | Slingshot boost, trajectory trail, chain tracking |
| `game/src/survey.js` | Surveying worlds, scan ping, Discovery Log, Meridian log fragments |
| `game/src/storm.js` | The Veil Storm front, timer, storm effects |
| `game/src/crew.js` | Crew feats, unlock conditions |
| `game/src/world.js` | World generation/layout (seeded), anomalies, refuel stations |
| `game/src/render.js` | Canvas drawing: ship, worlds, gravity rings, trajectory, HUD, minimap |
| `game/src/input.js` | Keyboard + mouse + autopilot waypoints |
| `game/src/audio.js` | Synthesized WebAudio: thrust, slingshot whoosh, scan ping, discovery chime |
| `game/src/main.js` | Game loop, state machine (start/play/end), wiring |
| `game/src/shots.js` | Deterministic `?shot=` modes for screenshots |

`main.ts` is the make.fun program/v1 entrypoint: it copies `game/` + `screenshots/` to `/output` (or `MAKEFUN_OUTPUT_DIR`) and writes `dossier.json` via `vendor/makefun-game.ts`.

## License

MIT — see [LICENSE](LICENSE).
