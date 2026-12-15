// Twin Tides — entry program.
// Hands the static game and its screenshots to the grader and writes
// the dossier the scorer rebuilds and compares byte for byte.

import { cpSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR || '/output';

mkdirSync(out, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (!existsSync(src)) {
    throw new Error(`missing ${part}/ next to main.ts`);
  }
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(out, 'dossier.json'), dossier);

console.log('Twin Tides handed in: game/ + screenshots/ + dossier.json ->', out);
console.log('dossier bytes:', dossier.length);
