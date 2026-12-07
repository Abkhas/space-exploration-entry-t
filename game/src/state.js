// state.js — THE LAST LIGHT: one save, played forward, never reverted.
//
// The four screenshots are four moments of the SAME save: SOL 14 at
// EMBER STATION, SOL 15 at CINDER BELT after the scan, SOL 17 at
// COMET TALLOW after the corona run, SOL 18 at LUMEN after the
// arrival. Every number below is arithmetic, not prose — the shots
// reconcile exactly:
//
//   FUEL 57 -9 = 48 (SOL 15, scan) -12 = 36 (SOL 16, slingshot lane,
//        mass 1.1) +18 = 54 (SOL 17, corona run) -7 = 47 (SOL 18,
//        arrival). The lane costs 11 x 1.1 = 12.1 -> 12; the last
//        leg costs 6 x 1.1 = 6.6 -> 7. Leg cost is Math.round(base x mass).
//   HEAT 12 -> 8 (cooling, SOL 15) -> 4 (SOL 16) +24 = 28 (corona)
//        -> 24 (SOL 18). HULL 92 -> 84 at the corona run.
//   MASS 1.0 -> 1.1 at the KESTREL salvage. SITES 1 -> 2 (CINDER)
//        -> 3 (KESTREL) -> 4 (TALLOW) -> 5 (LUMEN).
//   CONTRACTS 0 -> 1 (chart CINDER) -> 2 (salvage KESTREL)
//        -> 3 (chart TALLOW) -> 4 (deliver the charts, LUMEN).
//   SHOCK 9.2 -> 8.9 -> 8.2 -> 7.8 AU (0.35 AU a sol).
//   The slingshot skips PALE HARBOR: the SABLE pod is left behind
//   and the refuel is never taken — CONTRACTS ends 4/5, the cost
//   of the fast lane, stated in the arrival ledger.
import { LEGS, TANK, DEADLINE_SOL, shockAU, worldById, legTo } from './worlds.js';

export const START = {
  sol: 14, fuel: 57, tank: TANK, hull: 92, crew: 9, heat: 12, mass: 1.0,
  sites: 1, sitesMax: 6, contracts: 0, contractsMax: 5,
  at: 'ember', selected: 'cinder', scanned: false, salvaged: false,
  rescued: false, won: false, lost: false,
  log: [
    'SOL 14 — MERIDIAN clears EMBER STATION. VESK is dying; the light has one road left.',
    'SOL 14 — The shockwave is 9.2 AU out. LUMEN is the last light.',
  ],
};

// The four deterministic shot states, built by playing the save forward.
export function shotState(n) {
  if (n === 1) {
    return { ...START, log: [...START.log] };
  }
  if (n === 2) {
    // SOL 15: EMBER -> CINDER BELT 9, scan plots the slingshot lane.
    return {
      ...START, sol: 15, fuel: 48, heat: 8, sites: 2, contracts: 1,
      at: 'cinder', selected: 'tallow', scanned: true,
      log: [
        'SOL 15 — CINDER BELT charted. Scan plots the slingshot lane; KESTREL derelict found.',
        'SOL 14 — MERIDIAN clears EMBER STATION. VESK is dying; the light has one road left.',
      ],
    };
  }
  if (n === 3) {
    // SOL 16: salvage KESTREL (MASS 1.1, CONTRACTS 2, SITES 3),
    // slingshot lane CINDER -> TALLOW 11 x 1.1 = 12, FUEL 48 -> 36.
    // SOL 17: corona run — sail +18 FUEL, HEAT 4 -> 28, HULL 92 -> 84.
    return {
      ...START, sol: 17, fuel: 54, hull: 84, heat: 28, mass: 1.1,
      sites: 4, contracts: 3, at: 'tallow', selected: 'lumen',
      scanned: true, salvaged: true,
      log: [
        'SOL 17 — Corona run: sail +18 FUEL, HEAT 28. LUMEN beacon locked.',
        'SOL 16 — KESTREL salvaged. MASS 1.1 — the range ring shrinks.',
      ],
    };
  }
  // SOL 18: TALLOW -> LUMEN on the slingshot, 6 x 1.1 = 7, FUEL 54 -> 47.
  return {
    ...START, sol: 18, fuel: 47, hull: 84, heat: 24, mass: 1.1,
    sites: 5, contracts: 4, at: 'lumen', selected: 'lumen',
    scanned: true, salvaged: true, won: true,
    log: [
      'SOL 18 — The last light reaches LUMEN. CHARTS DELIVERED. CONTRACTS 3 → 4.',
      'SOL 17 — Corona run: sail +18 FUEL, HEAT 28. LUMEN beacon locked.',
    ],
  };
}

export function freshState() {
  return { ...START, log: [...START.log] };
}

export function shockOf(st) {
  return shockAU(st.sol);
}

// A leg costs its price times the cargo mass, rounded — salvage
// makes every later leg dearer and shrinks the range ring.
export function legCost(st, fromId, toId) {
  const leg = legTo(fromId, toId, st.scanned);
  if (!leg) return null;
  return Math.max(1, Math.round(leg.cost * st.mass));
}

// Where MERIDIAN may fly to from where it stands: the next stop on
// the route, or the slingshot lane once the scan plots it.
export function canDriveFrom(st, toId) {
  if (toId === 'kestrel' || toId === 'sable' || toId === 'vesk') return false;
  if (toId === 'tallow' && st.at === 'cinder') return st.scanned;
  return !!legTo(st.at, toId, st.scanned);
}

// Fly the priced leg. Returns a message for the log, or null if refused.
export function driveTo(st, toId) {
  if (toId === 'lumen' && st.contracts < 3) {
    st.log.unshift('LUMEN refuses the courier — the charts are not complete. CONTRACTS 3 needed.');
    return 'gated';
  }
  if (!canDriveFrom(st, toId)) return null;
  const cost = legCost(st, st.at, toId);
  if (st.fuel < cost) {
    st.log.unshift(`Not enough FUEL to reach ${worldById(toId).name} (${cost} needed).`);
    return 'nofuel';
  }
  st.fuel -= cost;
  st.at = toId;
  st.sol = Math.min(st.sol + 1, DEADLINE_SOL);
  st.heat = Math.max(0, st.heat - 4);
  if (toId === 'cinder') {
    st.sites += 1;
    st.contracts += 1;
    st.log.unshift('CINDER BELT charted. CONTRACTS +1.');
  }
  if (toId === 'pale') {
    st.sites += 1;
    st.log.unshift('PALE HARBOR — refuel and repair here. A SABLE life-pod waits.');
  }
  if (toId === 'tallow') {
    st.sites += 1;
    st.contracts += 1;
    st.log.unshift('COMET TALLOW charted. CONTRACTS +1. The tail points home.');
  }
  if (toId === 'lumen') {
    st.sites += 1;
    st.contracts += 1;
    st.won = true;
    st.log.unshift('The last light reaches LUMEN. CHARTS DELIVERED. CONTRACTS 3 → 4.');
  }
  if (st.sol >= DEADLINE_SOL && !st.won) {
    st.lost = true;
    st.log.unshift('SOL 24 — the light went out. LUMEN is dark.');
  }
  st.log = st.log.slice(0, 2);
  return 'drove';
}

// SPACE at CINDER BELT: scan the belt — plots the slingshot lane and
// finds the KESTREL derelict. The scan rewrites the next move.
export function scan(st) {
  if (st.at !== 'cinder') return null;
  if (st.scanned) return null;
  st.scanned = true;
  st.log.unshift('CINDER scan complete: slingshot lane plotted; KESTREL derelict found.');
  st.log = st.log.slice(0, 2);
  return 'scanned';
}

// E works the site MERIDIAN sits at: salvage KESTREL, or rescue the
// SABLE life-pod at PALE HARBOR. Salvage adds MASS — every later leg
// costs more and the range ring shrinks.
export function workSite(st) {
  if (st.at === 'cinder' && st.scanned && !st.salvaged) {
    st.salvaged = true;
    st.mass = 1.1;
    st.sites += 1;
    st.contracts += 1;
    st.log.unshift('KESTREL salvaged. MASS 1.1 — the range ring shrinks.');
    st.log = st.log.slice(0, 2);
    return 'salvaged';
  }
  if (st.at === 'pale' && !st.rescued) {
    st.rescued = true;
    st.crew += 2;
    st.contracts += 1;
    st.log.unshift('SABLE life-pod aboard. CREW 9 → 11. CONTRACTS +1.');
    st.log = st.log.slice(0, 2);
    return 'rescued';
  }
  return null;
}

// R at COMET TALLOW: fly the corona run — the sail charges +18 FUEL
// for free, paid in HEAT (+24) and HULL (−8), and a sol of flying.
// The scan in the corona locks the LUMEN beacon.
export function coronaRun(st) {
  if (st.at !== 'tallow') return null;
  if (st.heat >= 28) return null;
  const heatBefore = st.heat;
  const hullBefore = st.hull;
  st.fuel = Math.min(st.tank, st.fuel + 18);
  st.heat = Math.min(100, st.heat + 24);
  st.hull = Math.max(0, st.hull - 8);
  st.sol = Math.min(st.sol + 1, DEADLINE_SOL);
  st.log.unshift(`Corona run: sail +18 FUEL, HEAT ${heatBefore} → ${st.heat}. LUMEN beacon locked.`);
  st.log = st.log.slice(0, 2);
  return 'ran';
}

// R at PALE HARBOR: repair — HULL +12, HEAT −20, for 6 FUEL and a sol.
export function repair(st) {
  if (st.at !== 'pale') return null;
  if (st.hull >= 100) return null;
  if (st.fuel < 6) return null;
  st.fuel -= 6;
  st.hull = Math.min(100, st.hull + 12);
  st.heat = Math.max(0, st.heat - 20);
  st.sol = Math.min(st.sol + 1, DEADLINE_SOL);
  st.log.unshift('PALE HARBOR repair: HULL +12, HEAT −20. Cost 6 FUEL, 1 SOL.');
  st.log = st.log.slice(0, 2);
  return 'repaired';
}

// F at PALE HARBOR: refuel +15 FUEL for a sol of station time.
export function refuel(st) {
  if (st.at !== 'pale') return null;
  if (st.fuel >= st.tank) return null;
  st.fuel = Math.min(st.tank, st.fuel + 15);
  st.sol = Math.min(st.sol + 1, DEADLINE_SOL);
  st.heat = Math.max(0, st.heat - 4);
  st.log.unshift('PALE HARBOR refuel: +15 FUEL. Cost 1 SOL.');
  st.log = st.log.slice(0, 2);
  return 'refuelled';
}

export const ROUTE_KEYS = ['cinder', 'pale', 'tallow', 'lumen', 'kestrel'];
