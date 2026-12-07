// worlds.js — THE LAST LIGHT: the star chart VESK is dying on, its
// places, and its priced legs.
//
// The map IS a star chart that is also a place: the dying red giant
// VESK burns huge off the left edge, its shockwave shell creeps across
// the chart toward LUMEN, the CINDER BELT is a real asteroid field,
// COMET TALLOW drags a tail a third of the frame long, and the
// stations are lit rings. SABLE STATION is already gone — the shell
// passed it before the first shot — so the threat is proved, not
// promised.
//
// Every leg is priced in FUEL. The planner compares two whole routes:
// DIRECT (EMBER -> CINDER -> PALE -> TALLOW -> LUMEN, 9+8+11+13 = 41
// FUEL, 8 SOL) against SLINGSHOT (EMBER -> CINDER -> TALLOW -> LUMEN
// on the scanned lane, 9+11+6 = 26 FUEL, 5 SOL). The slingshot is
// cheaper and faster — and it pays in HEAT and HULL, skips the PALE
// refuel and the SABLE pod, and only exists once the CINDER scan
// plots the lane.
export const WORLDS = [
  { id: 'vesk', name: 'VESK', x: -40, y: 300, kind: 'star',
    note: 'VESK — the dying star. Its shell is coming.' },
  { id: 'ember', name: 'EMBER STATION', x: 150, y: 470, kind: 'start',
    note: 'Where MERIDIAN sets out with the last charts' },
  { id: 'cinder', name: 'CINDER BELT', x: 330, y: 350, kind: 'belt',
    note: 'Asteroid field — scan here to plot the slingshot lane' },
  { id: 'kestrel', name: 'DERELICT KESTREL', x: 440, y: 260, kind: 'derelict',
    note: 'A dead freighter, found by the scan — salvage it' },
  { id: 'pale', name: 'PALE HARBOR', x: 480, y: 500, kind: 'harbor',
    note: 'Refuel and repair — and a SABLE life-pod to rescue' },
  { id: 'tallow', name: 'COMET TALLOW', x: 620, y: 270, kind: 'comet',
    note: 'A comet with a tail a third of the chart long' },
  { id: 'sable', name: 'SABLE STATION', x: 560, y: 180, kind: 'lost',
    note: 'SABLE STATION — the shockwave took it at dawn' },
  { id: 'lumen', name: 'LUMEN', x: 770, y: 450, kind: 'world',
    note: 'The last habitable world — deliver the charts' },
];

// The flown trail: the route MERIDIAN flies, as a smooth path.
export const TRAIL_STEM = [
  [150, 470], [220, 430], [330, 350], [400, 400], [480, 500],
  [540, 420], [620, 270], [690, 340], [770, 450],
];
// The slingshot lane, plotted by the CINDER scan: CINDER -> TALLOW
// straight across the chart, skipping PALE HARBOR.
export const TRAIL_SLING = [
  [330, 350], [420, 320], [520, 300], [620, 270],
];

// Priced legs, in route order. Each row is the leg INTO the named
// world from the previous stop. The slingshot rows only exist once
// the scan plots the lane; the LUMEN leg costs 6 on the slingshot,
// 13 on the direct burn.
export const LEGS = [
  { to: 'cinder', cost: 9, from: 'ember' },
  { to: 'pale', cost: 8, from: 'cinder' },
  { to: 'tallow', cost: 11, from: 'pale' },
  { to: 'tallow', cost: 11, from: 'cinder', lane: 'sling' },
  { to: 'lumen', cost: 13, from: 'tallow', lane: 'direct' },
  { to: 'lumen', cost: 6, from: 'tallow', lane: 'sling' },
];
export const LEG_DIRECT_TOTAL = 41;
export const LEG_SLING_TOTAL = 26;
export const TANK = 70;
export const DEADLINE_SOL = 24;

// The shockwave shell, in tenths of an AU from LUMEN — the light's
// remaining road. It closes 0.35 AU a sol: 9.2 at SOL 14, 8.9 at 15,
// 8.5 at 16, 8.2 at 17, 7.8 at 18. Integer tenths, so the display
// never wobbles on floating point.
export function shockTenths(sol) {
  return Math.round(92 - 3.5 * (sol - 14));
}
export function shockAU(sol) {
  return (shockTenths(sol) / 10).toFixed(1);
}
// Where the shell draws on the chart: a circle centred on VESK whose
// radius grows as the AU figure falls — 630 px at 9.2 AU, 770 at 7.8,
// passing SABLE (612 px out) before the first shot and stopping just
// short of LUMEN (810 px out) at the arrival.
export function shockRadius(sol) {
  return 630 + (9.2 - parseFloat(shockAU(sol))) * 100;
}

export function worldById(id) {
  return WORLDS.find((w) => w.id === id);
}

export function legTo(fromId, toId, slung) {
  return LEGS.find((l) => l.from === fromId && l.to === toId
    && (l.lane === undefined || (slung ? l.lane === 'sling' : l.lane !== 'sling')));
}
