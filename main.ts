// Towline Rings entry builder (Node 22, standard library only).
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the vendored make.fun library. Deterministic: sorted
// traversal, no timestamps, no randomness in the output.
import { cpSync, mkdirSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });
for (const part of ['game', 'screenshots']) {
  const dest = join(out, part);
  if (existsSync(dest)) rmSync(dest, { recursive: true, force: true });
  cpSync(join(here, part), dest, { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`towline-rings: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
