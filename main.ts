// Tidebound Lantern — hand-in packer.
//
// The playable game lives beside this file as plain static files under
// game/ (open game/index.html from any static server; nothing is fetched
// from the network). This program only prepares the competition bundle:
// it stages game/ and screenshots/ into the destination directory and
// asks the vendored make.fun library to summarise that staged tree as
// dossier.json.
//
// Destination: $MAKEFUN_OUTPUT_DIR when set (handy for a local dry run),
// otherwise /output, which is where the grader collects the entry.
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The packer embeds no clock, randomness, or machine-specific paths, so
// packing the same tree twice yields byte-identical dossier output.

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

/** Directory containing this file; game/ and screenshots/ sit inside it. */
const repoRoot = fileURLToPath(new URL('.', import.meta.url));

/**
 * Limits the scorer enforces for this bounty. Passing the same values to
 * buildDossier means an oversized entry fails here, during a local run,
 * instead of failing silently at grading time. Only the text budget
 * shapes the dossier itself; the rest are refusal thresholds.
 */
const SCORER_LIMITS: DossierCaps = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 50_331_648,
  game_path_max_bytes: 1_000,
};

/** Where the bundle goes: the env override for local runs, else /output. */
function destinationDir(): string {
  const override = process.env.MAKEFUN_OUTPUT_DIR;
  return override === undefined || override === ''
    ? '/output'
    : resolve(override);
}

/**
 * Stage one source tree into the destination.
 *
 * game/ is mandatory — a missing tree should blow up loudly. The
 * screenshots folder is treated more gently: the destination always
 * gets a screenshots/ directory, and the source is copied only when it
 * exists, leaving buildDossier to report an empty gallery precisely.
 */
function stageTree(name: 'game' | 'screenshots', dest: string): void {
  const source = join(repoRoot, name);
  const target = join(dest, name);

  if (name === 'screenshots') {
    mkdirSync(target, { recursive: true });
    if (!existsSync(source)) return;
  }
  cpSync(source, target, { recursive: true });
}

/**
 * Build dossier.json from the staged tree and write it beside game/.
 * A DossierError is an expected refusal (a cap exceeded, a missing
 * index page, a bad screenshot): report its message and fail the run
 * without a stack trace. Anything else is a bug, so let it propagate.
 */
function emitDossier(dest: string): boolean {
  try {
    const payload = buildDossier(dest, SCORER_LIMITS);
    writeFileSync(join(dest, 'dossier.json'), payload);
    return true;
  } catch (problem) {
    if (!(problem instanceof DossierError)) throw problem;
    console.error(`tidebound packer: dossier refused — ${problem.message}`);
    return false;
  }
}

/** Pack the entry: stage both trees, then summarise them. */
function packEntry(): void {
  const dest = destinationDir();
  mkdirSync(dest, { recursive: true });

  stageTree('game', dest);
  stageTree('screenshots', dest);

  if (!emitDossier(dest)) {
    process.exitCode = 1;
  }
}

packEntry();
