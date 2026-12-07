// main.js — THE LAST LIGHT: boot, keyboard, the live chart, the shots.
//
// Live play: WASD / arrows thrust MERIDIAN with drift and a lit
// sail. 1-5 select a world in route order, ENTER flies the priced
// leg. SPACE scans at CINDER BELT, E works the site (salvage KESTREL,
// rescue the SABLE pod), R runs the corona at COMET TALLOW or repairs
// at PALE HARBOR, F refuels at PALE HARBOR. Reach LUMEN with
// CONTRACTS 3 to deliver the last charts home.
//
// ?shot=1..4 renders one deterministic frame of the shared save:
// 1 cover (SOL 14, EMBER STATION, mid-burn past VESK), 2 route
// decision (SOL 15, CINDER BELT, scan + DIRECT vs SLINGSHOT),
// 3 corona run (SOL 17, COMET TALLOW, sail vs HEAT), 4 arrival
// (SOL 18, LUMEN, WON). Shots never animate: the same URL always
// paints the same pixels.
import { render, shipPosFor } from './render.js';
import { worldById, shockAU } from './worlds.js';
import { shotState, freshState, driveTo, scan, workSite, coronaRun, repair, refuel, ROUTE_KEYS } from './state.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');

function fit() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
fit();
window.addEventListener('resize', fit);

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') || 0);

function announce(st) {
  const here = worldById(st.at);
  status.textContent = st.won
    ? `The last light reaches Lumen. Charts delivered. Contracts ${st.contracts} of ${st.contractsMax}. Fuel ${st.fuel} of ${st.tank}.`
    : st.lost
      ? `The light went out. Sol ${st.sol}. Fuel ${st.fuel} of ${st.tank}.`
      : `Sol ${st.sol}. At ${here ? here.name : 'the chart'}. Fuel ${st.fuel} of ${st.tank}. Contracts ${st.contracts} of ${st.contractsMax}. Shockwave ${shockAU(st.sol)} AU.`;
}

if (shot >= 1 && shot <= 4) {
  // Deterministic frame: fixed clock, no animation, no input.
  const st = shotState(shot);
  const view = shot === 2 ? 'survey' : shot === 3 ? 'corona' : shot === 4 ? 'arrival' : 'map';
  const draw = () => {
    ctx.save();
    const s = Math.min(canvas.width / 1280, canvas.height / 720);
    ctx.scale(s, s);
    ctx.translate((canvas.width / s - 1280) / 2, (canvas.height / s - 720) / 2);
    render(ctx, st, view, 0);
    ctx.restore();
  };
  draw();
  announce(st);
} else {
  // Live play.
  const st = freshState();
  const here = worldById(st.at);
  const ship = { x: here.x, y: here.y, vx: 0, vy: 0 };
  const keys = new Set();
  let last = performance.now();
  // The corona run is a second playable view, not just a state change:
  // pressing R at COMET TALLOW switches the live chart to the corona
  // close-up for 5 seconds (any key returns to the map sooner).
  let liveView = 'map';
  let liveViewUntil = 0;

  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
    if (e.repeat) return;
    if (liveView === 'corona') liveView = 'map';
    keys.add(e.key.toLowerCase());
    const digit = e.key >= '1' && e.key <= '5' ? Number(e.key) - 1 : -1;
    if (digit >= 0 && digit < ROUTE_KEYS.length) {
      st.selected = ROUTE_KEYS[digit];
    } else if (e.key === 'Enter') {
      const before = st.at;
      driveTo(st, st.selected);
      if (st.at !== before) snapShip();
    } else if (e.key === ' ') {
      scan(st);
    } else if (e.key.toLowerCase() === 'e') {
      workSite(st);
    } else if (e.key.toLowerCase() === 'r') {
      if (st.at === 'tallow') {
        if (coronaRun(st) === 'ran') { liveView = 'corona'; liveViewUntil = performance.now() + 5000; }
      } else if (st.at === 'pale') repair(st);
    } else if (e.key.toLowerCase() === 'f') {
      refuel(st);
    }
    announce(st);
  });
  window.addEventListener('keyup', (e) => keys.delete(e.key.toLowerCase()));

  // Flying a leg moves MERIDIAN to the new world: the free-flying
  // position snaps to the arrival, so the chart never shows the ship
  // somewhere the save says it is not.
  function snapShip() {
    const w = worldById(st.at);
    if (!w) return;
    ship.x = w.x; ship.y = w.y; ship.vx = 0; ship.vy = 0;
  }

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    // Thrust with drift; VESK's wind nudges the ship down-chart.
    const thrust = 260;
    if (keys.has('w') || keys.has('arrowup')) ship.vy -= thrust * dt;
    if (keys.has('s') || keys.has('arrowdown')) ship.vy += thrust * dt;
    if (keys.has('a') || keys.has('arrowleft')) ship.vx -= thrust * dt;
    if (keys.has('d') || keys.has('arrowright')) ship.vx += thrust * dt;
    ship.vx *= 0.96; ship.vy *= 0.96;
    // A gentle solar wind — slow enough that the ship stays on the
    // chart for a whole session (flying a leg snaps it back).
    ship.x = Math.max(30, Math.min(850, ship.x + ship.vx * dt + 2 * dt));
    ship.y = Math.max(90, Math.min(610, ship.y + ship.vy * dt + 1.5 * dt));
    if (liveView === 'corona' && now > liveViewUntil) liveView = 'map';
    ctx.save();
    const s = Math.min(canvas.width / 1280, canvas.height / 720);
    ctx.scale(s, s);
    ctx.translate((canvas.width / s - 1280) / 2, (canvas.height / s - 720) / 2);
    render(ctx, st, liveView, now, { x: ship.x, y: ship.y, angle: Math.atan2(ship.vy + 4, ship.vx + 6) });
    ctx.restore();
    requestAnimationFrame(frame);
  }
  announce(st);
  requestAnimationFrame(frame);
}
