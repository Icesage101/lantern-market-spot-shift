// Lantern Market: Spot the Shift, the hand-in program (Node 22, no dependencies).
//
// The game itself is plain static files under game/: open game/index.html through
// any static server and it plays offline, with no build step and no network
// request. This program's only job is to hand that game in. It copies game/ and
// screenshots/ from beside this file into the output directory and writes
// dossier.json there, the summary the judge reads, using the kit's vendored
// buildDossier library so the dossier matches the scorer's own rebuild byte for
// byte.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier, DossierError, type DossierCaps } from "./vendor/makefun-game.ts";

const repoDir = fileURLToPath(new URL(".", import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the scorer enforces: at most 4 screenshots of 256 KiB each, a game
// tree of at most 993 entries and 48 MiB, no path under game/ longer than 1000
// bytes, and a dossier text budget of 160 KiB. Passing them here means a local
// run refuses exactly what the grader would refuse, before anything is sent.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repoDir, name);
  if (!existsSync(from)) {
    throw new Error(`missing ${name}/ beside main.ts; nothing to hand in`);
  }
  cpSync(from, join(outputDir, name), { recursive: true });
}

// The judge sees 3 or 4 screenshots and the first by name is the cover, so say
// plainly what is about to be handed in and refuse a set the scorer would drop.
const shots = readdirSync(join(repoDir, "screenshots"))
  .filter((name) => /\.(png|jpe?g)$/i.test(name))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  console.error(`expected 3 or 4 screenshots, found ${shots.length}: ${shots.join(", ") || "none"}`);
  process.exit(1);
}
console.log(`screenshots: ${shots.join(", ")} (cover: ${shots[0]})`);

mkdirSync(outputDir, { recursive: true });
copyTree("game");
copyTree("screenshots");

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
  console.log(`handed in game/ and screenshots/ to ${outputDir} with dossier.json (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier refused: ${err.message}`);
    process.exitCode = 1;
  } else {
    throw err;
  }
}
