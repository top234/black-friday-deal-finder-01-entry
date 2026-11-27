// FridayFinds — hand-in program for the Black Friday deal finder entry.
//
// Written for this entry: when the scorer runs it, it assembles the
// finished site in the output folder and then describes that folder
// with make.fun's own dossier builder, so what gets judged is exactly
// what was put there. It only uses the Node 22 standard library plus
// the vendored dossier helper, and it never deletes the output folder
// first — the folder is handed over as it is found, then filled.

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

// Where the repository lives on disk, and where the finished entry goes.
const here = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outputDir, { recursive: true });

// Copy one named folder from the repository into the output, if the
// repository actually has it, and report how many entries it carried.
function handOver(folder: string): number {
  const from = join(here, folder);
  if (!existsSync(from)) {
    console.log(`no ${folder}/ in the repository, skipping it`);
    return 0;
  }
  cpSync(from, join(outputDir, folder), { recursive: true });
  const carried = readdirSync(from, { recursive: true }).length;
  console.log(`copied ${folder}/ (${carried} entries)`);
  return carried;
}

const appEntries = handOver('app');
handOver('screenshots');

// Describe the assembled output in make.fun's dossier format and leave
// that description alongside the site it describes.
const dossier = buildDossier(outputDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(outputDir, 'dossier.json'), dossier);

// Final summary line: how much of the site was handed over, and where.
console.log(`FridayFinds handed in: ${appEntries} app entries copied to ${outputDir}, dossier.json written there too`);
