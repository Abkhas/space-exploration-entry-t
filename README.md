# THE LAST LIGHT

Captain Mara Voss flies the light-sail courier MERIDIAN ahead of the
expanding shockwave of the dying red giant VESK, carrying the last
star-charts to the final habitable world, LUMEN, before the light goes
out.

A make.fun entry for the **best space exploration game** bounty
($175 USDC): https://make.fun/bounty/best-space-exploration-game-20261204-1200

## Play

Open `game/index.html` in a desktop browser (or serve `game/` on any
static server — `node serve.ts` serves it on http://localhost:8080).

- **WASD / arrows** — thrust MERIDIAN with drift and a lit sail.
- **1–5** — select a world in route order. **ENTER** — fly the priced leg.
- **SPACE** — scan at CINDER BELT (plots the slingshot lane, finds KESTREL).
- **E** — work the site (salvage KESTREL, rescue the SABLE life-pod).
- **R** — corona run at COMET TALLOW (sail +18 FUEL, HEAT +24, HULL −8),
  or repair at PALE HARBOR.
- **F** — refuel at PALE HARBOR (+15 FUEL).

Reach LUMEN with CONTRACTS 3 to deliver the last charts home. The
shockwave closes 0.35 AU a sol — the light goes out at SOL 24.

## Files

- `game/` — the game: `index.html` plus `src/worlds.js` (the chart),
  `src/state.js` (the save and its rules), `src/render.js` (the chart,
  the ship, the corona run), `src/main.js` (boot and keyboard).
- `main.ts` — hands the game in: copies `game/` and `screenshots/`
  to `/output` and writes `/output/dossier.json`.
- `screenshots/` — four frames of one save, played forward:
  1-cover, 2-route, 3-corona, 4-arrival.
