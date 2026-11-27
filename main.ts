// DealDocket's hand-in program (Node 22, standard library only).
//
// The entry itself is the static site in app/ — plain HTML, CSS and classic
// scripts with no build step, which loads nothing over the network. This
// program delivers it: it copies app/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun
// library (vendor/makefun-frontend.ts, left untouched on purpose: the
// dossier has to match what the library's own copy produces from the same
// files, byte for byte).
//
// Run it with:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// MAKEFUN_OUTPUT_DIR stands in for the grader's /output outside its
// container. Serve the site itself with `node serve.ts`.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const entryDir = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The site first, then the screenshots beside it, in the output directory.
mkdirSync(outputDir, { recursive: true });
cpSync(join(entryDir, 'app'), join(outputDir, 'app'), { recursive: true });

const shotsDir = join(entryDir, 'screenshots');
if (existsSync(shotsDir)) {
  mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
  cpSync(shotsDir, join(outputDir, 'screenshots'), { recursive: true });
}

// The caps mirror the bounty's own limits: at most 4 screenshots of at most
// 256 KiB each, and the app tree bounded in file count and total bytes.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

console.log(`DealDocket handed in to ${outputDir} (app/, screenshots/, dossier.json)`);
