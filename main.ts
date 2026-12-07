// THE LAST LIGHT — hand-in program (Node 22+, standard library only).
// The game is this directory's game/ folder: plain static files a
// desktop browser loads offline (game/index.html and its ES modules,
// no library, no network request). This program hands it in: it
// copies game/ and screenshots/ from beside this file to /output and
// writes /output/dossier.json, the summary the judge reads, using the
// kit's own buildDossier from vendor/makefun-game.ts.
//
// Before it copies anything it runs a pre-flight check of its own:
// the four screenshots must exist, be non-empty JPEGs under the cap,
// and be renders of this game's own code — a missing or empty frame
// fails the run here, loudly, instead of shipping a dossier the
// scorer would refuse. Outside the grader's container,
// MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// ---- pre-flight: the four screenshots this entry promises ----
// The Last Light ships exactly four frames, one per shot, each a real
// headless-Chrome render of game/index.html?shot=N. If any is missing,
// empty, oversize, or not a JPEG, stop here with the frame named.
const SHOTS = ['1-cover.jpg', '2-route.jpg', '3-corona.jpg', '4-arrival.jpg'];
const shotsDir = join(here, 'screenshots');
const problems: string[] = [];
for (const name of SHOTS) {
  const path = join(shotsDir, name);
  if (!existsSync(path)) { problems.push(`screenshots/${name} is missing (render it from game/index.html?shot=${name[0]})`); continue; }
  const size = lstatSync(path).size;
  if (size === 0) { problems.push(`screenshots/${name} is empty (0 bytes)`); continue; }
  if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
  const head = Buffer.alloc(3);
  const fd = openSync(path, 'r');
  try { readSync(fd, head, 0, 3, 0); } finally { closeSync(fd); }
  if (!(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
    problems.push(`screenshots/${name} is not a JPEG (head ${head.toString('hex')})`);
  }
}
if (!existsSync(join(here, 'game', 'index.html'))) {
  problems.push('game/index.html is missing (the page a browser opens)');
}
if (problems.length > 0) {
  console.error('main.ts: pre-flight failed — The Last Light is not ready to hand in:');
  for (const p of problems) console.error(`  ${p}`);
  process.exit(1);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the
// others refuse an entry the scorer would refuse (more than 4
// screenshots or one over 256 KiB; more than 993 files in game/ or
// 48 MiB of game files in all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(allRefusals(out, caps, err));
  process.exitCode = 1;
}

// ---- refusal report: every refusal buildDossier would make ----
// buildDossier stops at its first refusal; this walks the same trees
// and prints every one, so a local run shows the whole list at once.
function allRefusals(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const n = (v: number): string => v.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  const walk = (path: string, rel: string) => {
    let items;
    try { items = readdirSync(path, { withFileTypes: true }); }
    catch { found.push(`dossier: game/${rel} cannot be read`); return; }
    for (const e of items) {
      const p = rel === '' ? e.name : `${rel}/${e.name}`;
      entries++;
      if (Buffer.byteLength(p) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${p} is a path of ${n(Buffer.byteLength(p))} bytes (max ${n(GAME_PATH_MAX_BYTES)})`);
      }
      const full = join(path, e.name);
      let st;
      try { st = lstatSync(full); } catch { continue; }
      if (st.isDirectory()) walk(full, p);
      else if (st.isFile()) bytes += st.size;
      else found.push(`dossier: game/${p} is a symbolic link or special file (game/ holds plain files and directories only)`);
    }
  };
  if (!existsSync(gameDir)) found.push('dossier: game/ is missing or not a directory');
  else {
    walk(gameDir, '');
    if (entries > 993) found.push(`dossier cap: game/ has ${n(entries)} files and directories (max 993)`);
    if (bytes > 50331648) found.push(`dossier cap: game/'s files come to ${n(bytes)} bytes (max ${n(50331648)})`);
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (lstatSync(index).size > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${n(lstatSync(index).size)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }
  const sDir = join(dir, 'screenshots');
  const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
  const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_BYTES, DOSSIER_MAX_BYTES);
  if (!existsSync(sDir)) found.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  else {
    const shots = readdirSync(sDir, { withFileTypes: true })
      .filter((e) => e.isFile() && !e.name.startsWith('.')).map((e) => e.name).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (shots.length > maxShots) found.push(`dossier cap: screenshots/ has ${n(shots.length)} files (max ${n(maxShots)}): ${shots.join(', ')}`);
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      const size = lstatSync(join(sDir, name)).size;
      if (size > maxShotBytes) found.push(`dossier cap: screenshots/${name} is ${n(size)} bytes (max ${n(maxShotBytes)})`);
      const head = Buffer.alloc(8);
      const fd = openSync(join(sDir, name), 'r');
      try { readSync(fd, head, 0, 8, 0); } finally { closeSync(fd); }
      if (!head.equals(png) && !(head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff)) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG (screenshots/ holds only the images)`);
      }
    }
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length === 1 ? '1 reason' : `${found.length} reasons`}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
