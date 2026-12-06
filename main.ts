// NOVA DRIFT — the entrypoint (Node 22, standard library only). The game
// is this directory's game/ folder: plain static files a desktop browser
// loads offline (game/index.html and its ES modules, no library and no
// network request). This program hands it in: it copies game/ and
// screenshots/ from beside this file to /output and writes
// /output/dossier.json, the summary the judge reads, with the vendored
// make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { closeSync, cpSync, existsSync, lstatSync, mkdirSync, openSync, readdirSync, readSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, DossierError,
  GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The caps the scorer enforces (from the kit's RULES.txt): the game tree is
// at most 993 files and directories and 48 MiB, index.html at most 1 MiB,
// screenshots at most 4 files of 256 KiB each, the dossier at most 1.5 MiB
// of text. buildDossier refuses anything over them; the report below lists
// every refusal it can find, so a local run shows the whole story.
const caps = {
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
  console.error(refusalReport(out, err));
  process.exitCode = 1;
}

/** Every entry under `dir`, files and directories, with sizes and paths. */
function walkTree(dir) {
  const entries = [];
  const stack = [''];
  while (stack.length > 0) {
    const rel = stack.pop();
    let listing;
    try {
      listing = readdirSync(rel === '' ? dir : join(dir, rel), { withFileTypes: true });
    } catch {
      return { entries, unreadable: rel === '' ? dir : join(dir, rel) };
    }
    for (const item of listing) {
      const path = rel === '' ? item.name : `${rel}/${item.name}`;
      const full = join(dir, path);
      let stat;
      try {
        stat = lstatSync(full);
      } catch {
        entries.push({ path, kind: 'gone' });
        continue;
      }
      if (stat.isDirectory()) {
        entries.push({ path, kind: 'dir' });
        stack.push(path);
      } else if (stat.isFile()) {
        entries.push({ path, kind: 'file', bytes: stat.size });
      } else {
        entries.push({ path, kind: 'other' });
      }
    }
  }
  return { entries, unreadable: null };
}

function isPngOrJpeg(path) {
  const fd = openSync(path, 'r');
  const head = Buffer.alloc(8);
  try {
    readSync(fd, head, 0, 8, 0);
  } finally {
    closeSync(fd);
  }
  const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return head.equals(png) || (head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff);
}

/**
 * Every refusal buildDossier would make of `out`, one line each: a cap with
 * the path over it, or another rule a file breaks. buildDossier itself
 * stops at the first, so this walk is how a local run sees them all.
 */
function refusalReport(out, err) {
  const found = [];
  const n = (v) => v.toLocaleString('en-US');
  const gameDir = join(out, 'game');
  const { entries, unreadable } = walkTree(gameDir);
  if (unreadable !== null) {
    found.push(`dossier: game/ cannot be read (${unreadable})`);
  } else {
    const files = entries.filter((e) => e.kind === 'file');
    const total = files.reduce((sum, f) => sum + f.bytes, 0);
    if (entries.length > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${n(entries.length)} files and directories (max ${n(caps.game_max_files)})`);
    }
    if (total > caps.game_max_bytes) {
      found.push(`dossier cap: game/'s files come to ${n(total)} bytes (max ${n(caps.game_max_bytes)})`);
    }
    for (const entry of entries) {
      if (Buffer.byteLength(entry.path) > GAME_PATH_MAX_BYTES) {
        found.push(`dossier cap: game/${entry.path} is a path of ${n(Buffer.byteLength(entry.path))} bytes (max ${n(GAME_PATH_MAX_BYTES)})`);
      }
      if (entry.kind === 'other') found.push(`dossier: game/${entry.path} is a symbolic link or special file`);
      if (entry.kind === 'gone') found.push(`dossier: game/${entry.path} went away while being read`);
    }
    const index = files.find((f) => f.path === 'index.html');
    if (index === undefined) found.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (index.bytes > INDEX_HTML_MAX_BYTES) found.push(`dossier cap: game/index.html is ${n(index.bytes)} bytes (max ${n(INDEX_HTML_MAX_BYTES)})`);
  }
  const shotsDir = join(out, 'screenshots');
  const { entries: shots, unreadable: shotsUnreadable } = walkTree(shotsDir);
  if (shotsUnreadable !== null) {
    found.push('dossier: screenshots/ cannot be read');
  } else {
    const images = shots.filter((e) => e.kind === 'file' && !e.path.startsWith('.')).map((e) => e.path).sort();
    if (images.length === 0) found.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    if (images.length > Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)) {
      found.push(`dossier cap: screenshots/ has ${n(images.length)} files (max ${Math.min(caps.screenshots.max, DOSSIER_MAX_IMAGES)})`);
    }
    for (const name of images) {
      const shot = shots.find((e) => e.path === name);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters, not starting with . or -`);
      }
      if (shot.bytes > Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES)) {
        found.push(`dossier cap: screenshots/${name} is ${n(shot.bytes)} bytes (max ${n(Math.min(caps.screenshots.max_bytes, DOSSIER_MAX_BYTES))})`);
      }
      if (!isPngOrJpeg(join(shotsDir, name))) {
        found.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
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
