// ANGIN MUSIM entry builder, written for this entry.
//
// Preflights the repository (shots.json and screenshots/ agree both ways,
// every staged screenshot query is whitelisted, screenshot size cap, every
// module the game references exists under game/), stages game/ and
// screenshots/ into $MAKEFUN_OUTPUT_DIR (default /output), then builds the
// judging dossier with the vendored make.fun library under this bounty's
// caps. Deterministic: two runs produce byte-identical output.
import { chmodSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const outputDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};
const DOSSIER_TOTAL_CAP = 1_572_864;
const ALLOWED_SHOTS = new Set(['play', 'title', 'win', 'loss']);

function fail(message: string): never {
  throw new Error(`angin-musim preflight: ${message}`);
}

// --- shots.json <-> screenshots/ agreement, both directions ---------------
interface ShotEntry { name: string; query: string }
const shots = JSON.parse(readFileSync(join(root, 'shots.json'), 'utf8')) as ShotEntry[];
if (!Array.isArray(shots) || shots.length < 3 || shots.length > CAPS.screenshots.max) {
  fail(`shots.json must list 3-${CAPS.screenshots.max} screenshots`);
}
const declared = new Set<string>();
for (const shot of shots) {
  if (declared.has(shot.name)) fail(`duplicate screenshot name ${shot.name}`);
  declared.add(shot.name);
  const params = new URLSearchParams(shot.query.replace(/^\?/, ''));
  const scene = params.get('shot');
  if (!scene || !ALLOWED_SHOTS.has(scene)) fail(`staging query not whitelisted: ${shot.query}`);
  if (!/^\d+$/.test(params.get('seed') ?? '')) fail(`staging query needs a numeric seed: ${shot.query}`);
  for (const key of params.keys()) {
    if (key !== 'shot' && key !== 'seed') fail(`unexpected staging parameter ${key} in ${shot.query}`);
  }
  const file = join(root, 'screenshots', shot.name);
  if (!existsSync(file)) fail(`screenshots/${shot.name} declared but missing`);
  const size = statSync(file).size;
  if (size > CAPS.screenshots.max_bytes) fail(`screenshots/${shot.name} is ${size} bytes, over the cap`);
}
for (const name of readdirSync(join(root, 'screenshots'))) {
  if (!name.startsWith('.') && !declared.has(name)) fail(`screenshots/${name} exists but is not declared in shots.json`);
}

// --- every referenced module exists under game/ ---------------------------
const gameDir = join(root, 'game');
function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });
}
const gameFiles = walk(gameDir);
if (!existsSync(join(gameDir, 'index.html'))) fail('game/index.html is missing');
for (const file of gameFiles) {
  if (!/\.(html|js)$/.test(file)) continue;
  const source = readFileSync(file, 'utf8');
  const refs = [
    ...source.matchAll(/(?:from\s+|import\s*\(\s*|src=|href=)["'](\.[^"']+)["']/g),
  ].map((match) => match[1]);
  for (const ref of refs) {
    if (ref.startsWith('data:')) continue;
    const target = resolve(dirname(file), ref.split(/[?#]/)[0]);
    if (!target.startsWith(gameDir)) fail(`${file} references ${ref}, outside game/`);
    if (!existsSync(target)) fail(`${file} references missing module ${ref}`);
  }
}

// --- stage game/ + screenshots/ deterministically -------------------------
// The grader's /output is a root-owned mount: removing the directory itself
// fails with EACCES, so clear only the entries inside it.
mkdirSync(outputDir, { recursive: true });
for (const name of readdirSync(outputDir)) {
  rmSync(join(outputDir, name), { recursive: true, force: true });
}
cpSync(gameDir, join(outputDir, 'game'), { recursive: true });
cpSync(join(root, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });
// cpSync preserves source modes; the grader's /bot copy may be read-only, so
// normalise staged files/dirs to readable modes.
function makeReadable(dir: string): void {
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) makeReadable(path);
    else chmodSync(path, 0o644);
  }
}
makeReadable(join(outputDir, 'game'));
makeReadable(join(outputDir, 'screenshots'));

// --- dossier under the bounty caps -----------------------------------------
const dossier = buildDossier(outputDir, CAPS);
if (dossier.length > DOSSIER_TOTAL_CAP) {
  fail(`dossier is ${dossier.length} bytes, over the ${DOSSIER_TOTAL_CAP} total cap`);
}
writeFileSync(join(outputDir, 'dossier.json'), dossier);
chmodSync(join(outputDir, 'dossier.json'), 0o644);
console.log(`angin-musim: staged ${gameFiles.length} game files, ${shots.length} screenshots, dossier ${dossier.length} bytes -> ${outputDir}`);
