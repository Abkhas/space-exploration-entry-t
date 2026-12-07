// render.js — THE LAST LIGHT: a star chart that is also a place,
// a light-sail courier flown on screen, and a dying star.
//
// The map must read as a PLACE in one frame, not a diagram: VESK
// burns huge off the left edge and sheds its shell, the shockwave
// arc creeps across the chart shot to shot, the CINDER BELT is a
// real asteroid field, COMET TALLOW drags a tail a third of the
// frame long, and the stations are lit rings. MERIDIAN is always
// mid-transit with a lit sail and a curved thrust trail, and the
// controls are printed on the frame in every shot — the ship is
// FLOWN, not selected.
import { WORLDS, TRAIL_STEM, TRAIL_SLING, LEGS, LEG_DIRECT_TOTAL, LEG_SLING_TOTAL, TANK, DEADLINE_SOL, shockAU, shockRadius, worldById } from './worlds.js';

const MAP_W = 880, MAP_H = 640;
const PANEL_X = 895, PANEL_W = 375;

function text(ctx, s, x, y, size, color, weight = 'bold', align = 'left') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function outlined(ctx, s, x, y, size, color) {
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(7, 10, 24, 0.85)';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

function smoothPath(ctx, pts) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2;
    const my = (pts[i][1] + pts[i + 1][1]) / 2;
    ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
  }
  ctx.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]);
}

// Deterministic starfield: same seed, same sky, every render.
function seeded(seed) {
  let s = seed;
  return () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
}

// ---- deep space: nebulae and stars ----

function drawSpace(ctx) {
  ctx.fillStyle = '#070a18';
  ctx.fillRect(0, 0, MAP_W, MAP_H);
  // Nebula clouds: violet, teal, and a crimson wash near VESK.
  const clouds = [
    [700, 120, 260, 'rgba(58, 42, 107, 0.55)'],
    [640, 520, 220, 'rgba(18, 58, 74, 0.5)'],
    [300, 90, 200, 'rgba(107, 26, 26, 0.4)'],
    [120, 560, 180, 'rgba(42, 58, 107, 0.45)'],
  ];
  for (const [x, y, r, c] of clouds) {
    const g = ctx.createRadialGradient(x, y, 10, x, y, r);
    g.addColorStop(0, c);
    g.addColorStop(1, 'rgba(7, 10, 24, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // Stars.
  const rnd = seeded(7);
  for (let i = 0; i < 190; i++) {
    const x = rnd() * MAP_W, y = rnd() * MAP_H, r = 0.6 + rnd() * 1.4;
    ctx.fillStyle = rnd() > 0.85 ? 'rgba(255, 220, 160, 0.95)' : 'rgba(220, 232, 255, 0.85)';
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
}

// ---- VESK: the dying red giant, huge off the left edge ----

function drawVesk(ctx) {
  const cx = -40, cy = 300, r = 175;
  const g = ctx.createRadialGradient(cx + 60, cy - 40, 20, cx, cy, r);
  g.addColorStop(0, '#ffd97a');
  g.addColorStop(0.25, '#ff9a4a');
  g.addColorStop(0.6, '#c23a1a');
  g.addColorStop(1, '#5a1008');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  // Granulation: darker blotches on the burning face.
  const rnd = seeded(21);
  ctx.fillStyle = 'rgba(90, 16, 8, 0.5)';
  for (let i = 0; i < 16; i++) {
    const a = rnd() * Math.PI * 2, d = rnd() * (r - 30);
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, 8 + rnd() * 18, 0, Math.PI * 2); ctx.fill();
  }
  // Corona rays: bright spikes off the limb.
  ctx.strokeStyle = 'rgba(255, 180, 90, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = -0.9 + i * 0.22;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 6), cy + Math.sin(a) * (r - 6));
    ctx.lineTo(cx + Math.cos(a) * (r + 26 + (i % 3) * 10), cy + Math.sin(a) * (r + 26 + (i % 3) * 10));
    ctx.stroke();
  }
  // The bright limb.
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, -1.1, 1.3); ctx.stroke();
  text(ctx, 'VESK — THE DYING STAR', 150, 92, 14, '#ffb08a', 'bold', 'center');
}

// ---- the shockwave shell: a glowing arc creeping toward LUMEN ----

function drawShockwave(ctx, st) {
  const cx = -40, cy = 300, r = shockRadius(st.sol);
  ctx.save();
  ctx.strokeStyle = 'rgba(255, 120, 60, 0.28)';
  ctx.lineWidth = 14;
  ctx.beginPath(); ctx.arc(cx, cy, r, -1.0, 1.25); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 170, 90, 0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(cx, cy, r, -1.0, 1.25); ctx.stroke();
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(cx, cy, r - 12, -1.0, 1.25); ctx.stroke();
  ctx.restore();
  // Label rides the arc, just ahead of the chart's middle.
  const la = 0.12;
  const lx = cx + Math.cos(la) * r, ly = cy + Math.sin(la) * r;
  outlined(ctx, `SHOCKWAVE ${shockAU(st.sol)} AU`, lx, ly - 12, 13, '#ffb08a');
}

// ---- the flown trail and the range ring ----

function drawTrail(ctx, st) {
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#7fa8d8';
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 10]);
  smoothPath(ctx, TRAIL_STEM);
  ctx.stroke();
  ctx.setLineDash([]);
  // The slingshot lane: gold and dashed once the scan plots it,
  // a faint dotted rumour before that.
  if (st.scanned) {
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 9]);
    smoothPath(ctx, TRAIL_SLING);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    ctx.strokeStyle = 'rgba(255, 217, 122, 0.35)';
    ctx.lineWidth = 2;
    ctx.setLineDash([2, 9]);
    smoothPath(ctx, TRAIL_SLING);
    ctx.stroke();
    ctx.setLineDash([]);
    outlined(ctx, 'UNCHARTED — SCAN TO PLOT', 470, 296, 11, '#c8b48a');
  }
}

// The fuel range ring: how far MERIDIAN can still fly on this tank.
function drawRangeRing(ctx, st) {
  const here = worldById(st.at);
  if (!here || here.id === 'vesk') return;
  const r = st.fuel * 4.5;
  ctx.save();
  ctx.strokeStyle = 'rgba(143, 214, 160, 0.55)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.arc(here.x, here.y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.restore();
  const lx = here.x + r * 0.72, ly = here.y - r * 0.72;
  // The label rides the ring's north-east point — unless that point
  // falls under the right panel (LUMEN), when it rides the ring's
  // north point instead (north-west would sit on COMET TALLOW).
  const px = lx > 860 ? here.x : lx;
  const py = lx > 860 ? here.y - r - 12 : ly;
  text(ctx, `RANGE ${st.fuel} FUEL`, px, py, 12, '#8fd6a0', 'bold', 'center');
}

// ---- places on the chart ----

function drawStation(ctx, x, y, r, color, lit) {
  ctx.strokeStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * 0.55, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - r, y); ctx.lineTo(x + r, y); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y - r); ctx.lineTo(x, y + r); ctx.stroke();
  ctx.fillStyle = lit;
  for (const a of [0.4, 1.8, 3.4, 4.9]) {
    ctx.beginPath(); ctx.arc(x + Math.cos(a) * r * 0.78, y + Math.sin(a) * r * 0.78, 2.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = '#dbe7ff';
  ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill();
}

function drawPlaces(ctx, st) {
  // SABLE STATION: already swallowed — dashed outline, no lights.
  ctx.save();
  ctx.strokeStyle = '#6e6a72';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 7]);
  ctx.beginPath(); ctx.arc(560, 180, 22, 0, Math.PI * 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(110, 106, 114, 0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(545, 172); ctx.lineTo(560, 188); ctx.lineTo(575, 174); ctx.stroke();
  ctx.restore();
  outlined(ctx, 'SABLE STATION', 560, 148, 14, '#8a8690');
  text(ctx, 'SWALLOWED — THE SHELL PASSED IT', 560, 216, 11, '#8a8690', 'bold', 'center');

  // CINDER BELT: a real asteroid field — grey rocks of all sizes.
  const rnd = seeded(31);
  for (let i = 0; i < 16; i++) {
    const x = 280 + rnd() * 110, y = 300 + rnd() * 105, r = 4 + rnd() * 11;
    ctx.fillStyle = i % 3 ? '#7a7268' : '#5a5248';
    ctx.beginPath();
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2, rr = r * (0.75 + rnd() * 0.5);
      const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr;
      if (k === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(220, 210, 190, 0.35)';
    ctx.beginPath(); ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.3, 0, Math.PI * 2); ctx.fill();
  }

  // COMET TALLOW: a bright head and a tail a third of the frame long.
  const tg = ctx.createLinearGradient(620, 270, 860, 80);
  tg.addColorStop(0, 'rgba(180, 230, 255, 0.85)');
  tg.addColorStop(0.4, 'rgba(120, 180, 230, 0.35)');
  tg.addColorStop(1, 'rgba(120, 180, 230, 0)');
  ctx.fillStyle = tg;
  ctx.beginPath();
  ctx.moveTo(620, 270);
  ctx.lineTo(860, 60);
  ctx.lineTo(872, 96);
  ctx.lineTo(636, 292);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8f6ff';
  ctx.beginPath(); ctx.arc(620, 270, 13, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#9fd4ff';
  ctx.beginPath(); ctx.arc(620, 270, 8, 0, Math.PI * 2); ctx.fill();

  // Stations and worlds.
  drawStation(ctx, 150, 470, 20, '#ffd97a', '#ffd97a'); // EMBER STATION
  drawStation(ctx, 480, 500, 22, '#7fe0d0', '#7fe0d0'); // PALE HARBOR
  // KESTREL derelict: dark hull, one blinking lamp — visible after the scan.
  if (st.scanned) {
    ctx.save();
    ctx.translate(440, 260);
    ctx.rotate(-0.5);
    ctx.fillStyle = '#4a4238';
    ctx.fillRect(-26, -7, 52, 14);
    ctx.fillStyle = '#8a7a5c';
    ctx.fillRect(10, -4, 14, 8);
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(-20, 0, 3, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  // LUMEN: the last habitable world — blue-green, atmosphere, rings.
  const lg = ctx.createRadialGradient(770, 450, 8, 770, 450, 42);
  lg.addColorStop(0, '#bfe8d0');
  lg.addColorStop(0.5, '#3f9e7a');
  lg.addColorStop(1, '#1a4a5a');
  ctx.fillStyle = lg;
  ctx.beginPath(); ctx.arc(770, 450, 38, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(140, 220, 190, 0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.ellipse(770, 450, 58, 16, -0.25, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = 'rgba(220, 245, 235, 0.8)';
  ctx.beginPath(); ctx.arc(752, 436, 7, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(786, 462, 5, 0, Math.PI * 2); ctx.fill();

  // Labels, clear of the trail.
  const labels = [
    ['EMBER STATION', 150, 508, '#ffe9b8'], ['CINDER BELT', 330, 478, '#dbe7ff'],
    ['PALE HARBOR', 480, 540, '#bfe8e0'], ['COMET TALLOW', 620, 312, '#cfe8ff'],
    ['LUMEN', 770, 512, '#bfe8d0'],
  ];
  for (const [name, x, y, color] of labels) outlined(ctx, name, x, y, 15, color);
  if (st.scanned) outlined(ctx, 'DERELICT KESTREL', 440, 232, 13, '#ffd97a');
  // Selected world gets a gold ring.
  const sel = worldById(st.selected);
  if (sel && !['vesk', 'sable', 'kestrel'].includes(sel.id)) {
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(sel.x, sel.y, 30, 0, Math.PI * 2); ctx.stroke();
  }
}

// ---- MERIDIAN, mid-transit, sail lit, thrust trailing ----

function drawShip(ctx, x, y, angle, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(1.25, 1.25);
  // Thrust: a curved flame trail behind the hull, plus chevrons.
  ctx.fillStyle = 'rgba(255, 150, 60, 0.7)';
  for (let i = 0; i < 6; i++) {
    ctx.beginPath(); ctx.arc(-26 - i * 14, (i % 2 ? 6 : -6) - i * 1.5, 5 - i * 0.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 200, 120, 0.85)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i++) {
    const d = -20 - i * 16;
    ctx.beginPath(); ctx.moveTo(d, -9); ctx.lineTo(d - 10, 0); ctx.lineTo(d, 9); ctx.stroke();
  }
  // The light-sail: a big lit triangle, gold and translucent.
  const sg = ctx.createLinearGradient(0, -34, 0, 34);
  sg.addColorStop(0, 'rgba(255, 230, 160, 0.95)');
  sg.addColorStop(1, 'rgba(255, 180, 90, 0.55)');
  ctx.fillStyle = sg;
  ctx.beginPath();
  ctx.moveTo(6, 0); ctx.lineTo(-30, -34); ctx.lineTo(-30, 34);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.9)';
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-30, -34); ctx.lineTo(-30, 34); ctx.closePath(); ctx.stroke();
  // The hull: a sleek dart, nose down the trail.
  ctx.fillStyle = '#c8d4ee';
  ctx.beginPath();
  ctx.moveTo(22, 0); ctx.lineTo(6, -7); ctx.lineTo(-8, -7); ctx.lineTo(-12, 0); ctx.lineTo(-8, 7); ctx.lineTo(6, 7);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#2e4a6b';
  ctx.fillRect(-2, -3, 10, 6);
  ctx.fillStyle = t % 2 < 1 ? '#ffd97a' : '#ff9a7a';
  ctx.beginPath(); ctx.arc(24, 0, 2.5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// Ship heading: down the trail, per world.
const HEADINGS = {
  ember: 0.45, cinder: 0.7, kestrel: 0.6, pale: 0.35, tallow: 0.9, lumen: 0.8,
};

// Ship position per view: shot 1 flies mid-transit, the rest sit at
// their worlds; the live ship free-flies from its own position.
export function shipPosFor(st, view) {
  if (view === 'map' && st.at === 'ember' && !st.won) return { x: 245, y: 415, angle: 0.45 };
  const w = worldById(st.at);
  if (!w) return { x: 150, y: 470, angle: 0.45 };
  return { x: w.x, y: w.y, angle: HEADINGS[w.id] ?? 0.5 };
}

// ---- right panel: route, planner, contracts ----

function legCostShown(st, fromId, toId) {
  const leg = LEGS.find((l) => l.from === fromId && l.to === toId);
  if (!leg) return null;
  return Math.max(1, Math.round(leg.cost * st.mass));
}

function drawRightPanel(ctx, st, mode) {
  ctx.fillStyle = '#0d1526';
  ctx.fillRect(PANEL_X, 0, PANEL_W, MAP_H);
  ctx.strokeStyle = '#2a3a5c';
  ctx.strokeRect(PANEL_X + 0.5, 0.5, PANEL_W - 1, MAP_H - 1);

  text(ctx, 'ROUTE — PRICED LEGS', PANEL_X + 14, 30, 16, '#ffd97a');
  let y = 58;
  const rows = [
    ['EMBER → CINDER', legCostShown(st, 'ember', 'cinder'), st.at === 'cinder'],
    ['CINDER → PALE', legCostShown(st, 'cinder', 'pale'), st.at === 'pale'],
    ['PALE → TALLOW', legCostShown(st, 'pale', 'tallow'), st.at === 'tallow'],
    ['CINDER → TALLOW · SLING', st.scanned ? legCostShown(st, 'cinder', 'tallow') : '???', st.at === 'tallow' && st.scanned],
    ['TALLOW → LUMEN', st.scanned ? `13 · 6 SLING` : '13', st.at === 'lumen'],
  ];
  for (const [name, cost, here] of rows) {
    text(ctx, name, PANEL_X + 14, y, 15, here ? '#8fd6a0' : '#dbe7ff');
    text(ctx, String(cost), PANEL_X + PANEL_W - 16, y, 15, '#dbe7ff', 'bold', 'right');
    y += 26;
  }
  text(ctx, `DIRECT ${LEG_DIRECT_TOTAL} FUEL · SLINGSHOT ${LEG_SLING_TOTAL} FUEL`, PANEL_X + 14, y + 6, 13, '#ffb08a');
  y += 44;

  if (mode === 'arrival') {
    ctx.strokeStyle = '#8fd6a0';
    ctx.lineWidth = 2;
    ctx.strokeRect(PANEL_X + 12, y, PANEL_W - 24, 150);
    text(ctx, 'THE LAST LIGHT — DELIVERED', PANEL_X + 26, y + 26, 16, '#8fd6a0');
    text(ctx, 'CHART 1 — CINDER BELT, SOL 15', PANEL_X + 26, y + 52, 14, '#dbe7ff', 'normal');
    text(ctx, 'SALVAGE — KESTREL, SOL 15', PANEL_X + 26, y + 76, 14, '#dbe7ff', 'normal');
    text(ctx, 'CHART 2 — COMET TALLOW, SOL 16', PANEL_X + 26, y + 100, 14, '#dbe7ff', 'normal');
    text(ctx, 'DELIVERY — LUMEN, SOL 18', PANEL_X + 26, y + 124, 14, '#dbe7ff', 'normal');
    text(ctx, 'SABLE POD left at PALE — CONTRACTS 4/5', PANEL_X + 26, y + 146, 12, '#ffb08a', 'normal');
  } else if (mode === 'survey') {
    // DIRECT vs SLINGSHOT — the decision, on screen.
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 2;
    ctx.strokeRect(PANEL_X + 12, y, PANEL_W - 24, 168);
    text(ctx, 'DIRECT vs SLINGSHOT', PANEL_X + 26, y + 26, 16, '#ffd97a');
    text(ctx, 'DIRECT — 41 FUEL · 8 SOL · safe', PANEL_X + 26, y + 52, 14, '#ffe9b8', 'normal');
    text(ctx, 'PALE refuel +15 · pod +1 CONTRACT', PANEL_X + 26, y + 74, 13, '#dbe7ff', 'normal');
    text(ctx, 'SLINGSHOT — 26 FUEL · 5 SOL', PANEL_X + 26, y + 100, 14, '#ffe9b8', 'normal');
    text(ctx, 'HEAT +24 · HULL −8 · repair 6 FUEL', PANEL_X + 26, y + 122, 13, '#dbe7ff', 'normal');
    text(ctx, 'skips PALE — the pod stays behind', PANEL_X + 26, y + 144, 13, '#ffb08a', 'normal');
    text(ctx, 'SLINGSHOT CHOSEN', PANEL_X + 26, y + 166, 13, '#8fd6a0', 'bold');
    y += 186;
    ctx.strokeStyle = '#2a3a5c';
    ctx.strokeRect(PANEL_X + 12, y, PANEL_W - 24, 92);
    text(ctx, 'SCAN 100% — LANE PLOTTED', PANEL_X + 26, y + 26, 15, '#8fd6a0');
    text(ctx, 'KESTREL derelict found — salvage it', PANEL_X + 26, y + 52, 14, '#dbe7ff', 'normal');
    text(ctx, 'before the shell takes it too.', PANEL_X + 26, y + 74, 14, '#dbe7ff', 'normal');
  } else {
    // ONE LIGHT, ONE CHOICE — the dilemma, and the contracts.
    ctx.strokeStyle = '#ffd97a';
    ctx.lineWidth = 2;
    ctx.strokeRect(PANEL_X + 12, y, PANEL_W - 24, 150);
    text(ctx, 'ONE LIGHT, ONE CHOICE', PANEL_X + 26, y + 26, 16, '#ffd97a');
    text(ctx, `FUEL ${st.fuel} — the chart asks ${LEG_DIRECT_TOTAL};`, PANEL_X + 26, y + 52, 14, '#ffe9b8', 'normal');
    text(ctx, 'the slingshot asks 26, paid in HEAT;', PANEL_X + 26, y + 74, 14, '#ffe9b8', 'normal');
    text(ctx, 'and salvage makes every later leg', PANEL_X + 26, y + 96, 14, '#ffe9b8', 'normal');
    text(ctx, 'dearer — the ring shrinks.', PANEL_X + 26, y + 118, 14, '#ffe9b8', 'normal');
    text(ctx, 'FLY CLOSE TO VESK, SAIL FREE — BURN HULL', PANEL_X + 26, y + 142, 12, '#dbe7ff', 'normal');
    y += 168;
    ctx.strokeStyle = '#2a3a5c';
    ctx.strokeRect(PANEL_X + 12, y, PANEL_W - 24, 110);
    text(ctx, 'THE LAST LIGHT — FIVE CONTRACTS', PANEL_X + 26, y + 26, 15, '#cfe6ff');
    text(ctx, 'CHART CINDER · SALVAGE KESTREL', PANEL_X + 26, y + 52, 14, '#dbe7ff', 'normal');
    text(ctx, 'CHART TALLOW · RESCUE SABLE POD', PANEL_X + 26, y + 76, 14, '#dbe7ff', 'normal');
    text(ctx, 'DELIVER THE CHARTS TO LUMEN', PANEL_X + 26, y + 100, 14, '#dbe7ff', 'normal');
  }
  // The shockwave line, always at the panel's foot.
  text(ctx, `SHOCKWAVE ${shockAU(st.sol)} AU — LIGHT OUT SOL ${DEADLINE_SOL}`, PANEL_X + 14, MAP_H - 16, 13, '#ff9a7a', 'bold');
}

// ---- bottom bar: resources + log ----

function drawBottomBar(ctx, st) {
  ctx.fillStyle = '#0b1226';
  ctx.fillRect(0, MAP_H, 1280, 80);
  ctx.strokeStyle = '#2a3a5c';
  ctx.beginPath(); ctx.moveTo(0, MAP_H + 0.5); ctx.lineTo(1280, MAP_H + 0.5); ctx.stroke();
  const items = [
    `FUEL ${st.fuel}/${st.tank}`, `HULL ${st.hull}%`, `CREW ${st.crew}`,
    `HEAT ${st.heat}%`, `MASS ${st.mass.toFixed(1)}×`, `SITES ${st.sites}/${st.sitesMax}`,
    `CONTRACTS ${st.contracts}/${st.contractsMax}`, `SHOCK ${shockAU(st.sol)} AU`,
  ];
  let x = 16;
  for (const item of items) {
    const bold = item.startsWith('FUEL') || item.startsWith('SHOCK');
    text(ctx, item, x, MAP_H + 26, 16, '#e8eefc', bold ? 'bold' : 'normal');
    x += ctx.measureText(item).width + 24;
  }
  text(ctx, 'DISCOVERY LOG', 16, MAP_H + 50, 12, '#ffd97a');
  text(ctx, st.log[0] ?? '', 16, MAP_H + 68, 13, '#c8d4ee', 'normal');
}

// ---- the controls strip: printed on the frame, every shot ----

function drawControls(ctx) {
  ctx.fillStyle = 'rgba(11, 18, 38, 0.88)';
  ctx.fillRect(180, 602, 520, 26);
  ctx.strokeStyle = '#2a3a5c';
  ctx.strokeRect(180.5, 602.5, 520, 26);
  text(ctx, 'WASD THRUST · SPACE SCAN · E WORK · R CORONA · F REFUEL · 1–5 SELECT · ENTER FLY', 440, 620, 13, '#cfe6ff', 'bold', 'center');
}

// ---- banners ----

function banner(ctx, title, sub, y = 540, x = (MAP_W - 640) / 2) {
  const w = 640;
  ctx.fillStyle = 'rgba(11, 18, 38, 0.92)';
  ctx.fillRect(x, y, w, 56);
  ctx.strokeStyle = '#8fd6a0';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, 56);
  text(ctx, title, x + w / 2, y + 26, 22, '#e8f5e9', 'bold', 'center');
  text(ctx, sub, x + w / 2, y + 48, 15, '#8fd6a0', 'normal', 'center');
}

// ---- the corona run (shot 3): a second playable view ----

function drawCorona(ctx, st) {
  // VESK's limb fills the left two-thirds: a burning wall.
  const g = ctx.createLinearGradient(0, 0, 620, 0);
  g.addColorStop(0, '#ffd97a');
  g.addColorStop(0.3, '#ff8a3a');
  g.addColorStop(0.65, '#a02808');
  g.addColorStop(1, '#1a0505');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 640, MAP_H);
  // Granulation + flare arcs on the limb.
  const rnd = seeded(41);
  ctx.fillStyle = 'rgba(90, 16, 8, 0.45)';
  for (let i = 0; i < 22; i++) {
    const x = rnd() * 600, y = rnd() * MAP_H;
    ctx.beginPath(); ctx.arc(x, y, 10 + rnd() * 26, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255, 220, 150, 0.7)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const y = 60 + i * 72;
    ctx.beginPath(); ctx.arc(120 + (i % 2) * 60, y, 60 + (i % 3) * 20, -0.7, 0.9); ctx.stroke();
  }
  // Deep space on the right third, where the sail flies.
  ctx.fillStyle = '#070a18';
  ctx.fillRect(640, 0, MAP_W - 640, MAP_H);
  const rnd2 = seeded(43);
  for (let i = 0; i < 40; i++) {
    ctx.fillStyle = 'rgba(220, 232, 255, 0.8)';
    ctx.beginPath(); ctx.arc(640 + rnd2() * 240, rnd2() * MAP_H, 0.8 + rnd2() * 1.2, 0, Math.PI * 2); ctx.fill();
  }
  // MERIDIAN in the corona, sail blazing, thrust trailing.
  drawShip(ctx, 700, 330, 0.15, 0);
  // Gauges: SAIL CHARGE vs HEAT, big and readable.
  ctx.fillStyle = 'rgba(11, 18, 38, 0.92)';
  ctx.fillRect(150, 84, 580, 96);
  ctx.strokeStyle = '#ffd97a';
  ctx.lineWidth = 2;
  ctx.strokeRect(150, 84, 580, 96);
  text(ctx, 'CORONA RUN — TRIM THE SAIL', 440, 112, 18, '#ffd97a', 'bold', 'center');
  text(ctx, 'SAIL CHARGE', 168, 140, 13, '#ffe9b8');
  ctx.fillStyle = '#2a3a5c';
  ctx.fillRect(290, 128, 300, 16);
  ctx.fillStyle = '#ffd97a';
  ctx.fillRect(290, 128, 300, 16);
  text(ctx, '100% · +18 FUEL', 600, 142, 13, '#8fd6a0', 'bold');
  text(ctx, 'HEAT', 168, 168, 13, '#ff9a7a');
  ctx.fillStyle = '#2a3a5c';
  ctx.fillRect(290, 156, 300, 16);
  ctx.fillStyle = '#ff6a4a';
  ctx.fillRect(290, 156, 300 * Math.min(1, st.heat / 100), 16);
  text(ctx, `${st.heat}%`, 600, 170, 13, '#ff9a7a', 'bold');
  // Trim controls, on the frame.
  text(ctx, 'W/S TRIM · B BRAKE · SPACE SCAN', 440, 200, 13, '#cfe6ff', 'bold', 'center');
  // The scan answers mid-frame.
  banner(ctx, 'SIGNAL — LUMEN BEACON LOCKED', 'BEARING PLOTTED · THE LAST LEG IS OPEN', 480, 140);
  // Corona depth rail on the left: 1.2 AU at the top, 0.0 at the
  // surface — the coral tick is VESK itself.
  ctx.fillStyle = 'rgba(11, 18, 38, 0.85)';
  ctx.fillRect(0, 0, 130, MAP_H);
  text(ctx, 'CORONA', 16, 100, 16, '#ffd97a');
  for (const [d, y, c] of [['1.2 AU', 180, '#dbe7ff'], ['0.8 AU', 320, '#dbe7ff'], ['0.4 AU', 460, '#dbe7ff'], ['0.0 AU', 600, '#ff9a7a']]) {
    ctx.strokeStyle = '#2a3a5c';
    ctx.beginPath(); ctx.moveTo(16, y); ctx.lineTo(114, y); ctx.stroke();
    text(ctx, d, 16, y - 8, 13, c);
  }
}

// ---- top band: title, fiction, threat ----

function drawTop(ctx, st) {
  text(ctx, 'THE LAST LIGHT', 16, 34, 26, '#f2ead8');
  text(ctx, 'Captain Mara Voss · light-sail courier MERIDIAN · VESK — the dying star', 16, 56, 14, '#e8dcc8', 'normal');
  text(ctx, 'THE SHOCKWAVE IS COMING', MAP_W - 16, 30, 15, '#ff9a7a', 'bold', 'right');
  text(ctx, `SOL ${st.sol} · LIGHT OUT SOL ${DEADLINE_SOL} · SHOCK ${shockAU(st.sol)} AU`, MAP_W - 16, 50, 13, '#d8b48c', 'normal', 'right');
}

// ---- main entry ----

export function render(ctx, st, view, t = 0, shipPos = null) {
  ctx.clearRect(0, 0, 1280, 720);
  if (view === 'corona') {
    drawCorona(ctx, st);
    drawRightPanel(ctx, st, 'map');
    drawBottomBar(ctx, st);
    drawTop(ctx, st);
    return;
  }
  drawSpace(ctx);
  drawVesk(ctx);
  drawShockwave(ctx, st);
  drawTrail(ctx, st);
  drawRangeRing(ctx, st);
  drawPlaces(ctx, st);
  const pos = shipPos ?? shipPosFor(st, view);
  drawShip(ctx, pos.x, pos.y, pos.angle ?? 0.5, t);
  drawControls(ctx);
  drawRightPanel(ctx, st, (view === 'arrival' || st.won) ? 'arrival' : view === 'survey' ? 'survey' : 'map');
  if (view === 'survey') banner(ctx, 'SCAN 100% — SLINGSHOT LANE PLOTTED', 'KESTREL DERELICT FOUND · SITES 1 → 2 · CONTRACTS 0 → 1', 540);
  if (view === 'arrival' || st.won) banner(ctx, 'THE LAST LIGHT REACHES LUMEN', 'CHARTS DELIVERED · CONTRACTS 3 → 4 · THE LIGHT LIVES', 540);
  if (st.lost) banner(ctx, 'THE LIGHT WENT OUT', 'SOL 24 — LUMEN IS DARK', 540);
  drawBottomBar(ctx, st);
  drawTop(ctx, st);
}
