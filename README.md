[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/24521060-bit/makefun-space-game/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/24521060-bit/makefun-space-game/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

# NOVA DRIFT

A 80-second survey of the Meridian Reach: pilot a survey ship across a
star map, scan six worlds, mind your fuel, and bring the findings home.
An entry for the make.fun bounty
[Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200).

## How to play

Run a static server — `node serve.ts` serves `game/` on
http://localhost:8080 (any static file server works) — and open that page
in a desktop browser. Opening `game/index.html` straight from disk does
NOT work: browsers block ES modules over `file://`. No build step, no
network requests.

- **WASD / arrow keys** — thrust. The ship drifts; plan your burns.
- **Click the map** — set an autopilot destination. Click again to retarget.
- **E** (or the SCAN button) — scan a planet when you are close to it.
  Each scan takes 2 seconds and reveals the planet's resource.
- **P** — pause. **M** — mute the bleeps. **Enter** — launch / fly again.

Survey all six worlds, then fly home and dock at Meridian Station within
the 80 seconds: the mission is only complete when the ship docks at Meridian Station. Fuel
burns with thrust and refills only at the station, so the route is the
decision: the far worlds pay more, but the way back costs fuel too, and
running dry far from home ends the run.

## Layout

- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the kit's library.
- `game/index.html` — the page; everything else is an ES module under
  `game/src/`, one file per job: `config`, `random`, `ship`, `world`,
  `scan`, `log`, `input`, `audio`, `render`, `shots`, `main`.
- `game/src/shots.js` — the staged screenshot scenes (`?shot=cover|play|scan|end`),
  played forward from a fresh world by the same autopilot that flies the game.
- `vendor/makefun-game.ts` — the kit's library, copied unchanged.
- `screenshots/` — real renders of the game's own code in a browser.
