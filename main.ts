// main.ts — entrypoint: copies game/ and screenshots/ into the output
// directory and writes dossier.json via the kit's buildDossier.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { buildDossier, DossierError } from "./vendor/makefun-game.ts";

const rootDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

mkdirSync(outputDir, { recursive: true });

const gameSrc = join(rootDir, "game");
const shotsSrc = join(rootDir, "screenshots");
if (existsSync(gameSrc)) cpSync(gameSrc, join(outputDir, "game"), { recursive: true });
if (existsSync(shotsSrc)) cpSync(shotsSrc, join(outputDir, "screenshots"), { recursive: true });

const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(outputDir, caps);
  writeFileSync(join(outputDir, "dossier.json"), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(err.message);
    process.exit(1);
  }
  throw err;
}
