/**
 * Reads data/repdb-mapping.json (repdbId -> our exercise slug, produced by
 * map-repdb-exercises.ts) and upserts one ExerciseMedia row per resolved mapping, pointing at
 * the .webp files import-repdb.ts already wrote to public/exercise-media/repdb/.
 *
 * Idempotent: each row is upserted on the (exerciseId, source) unique constraint, so re-running
 * against an unchanged mapping updates the same rows instead of creating duplicates.
 *
 * Usage: npm run db:seed-repdb
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { PrismaClient } from "@prisma/client";
import { REPDB_RELEASE_TAG } from "./repdb-shared";

const PROJECT_ROOT = join(__dirname, "..");
const MEDIA_DIR = join(PROJECT_ROOT, "public/exercise-media/repdb");
const MAPPING_PATH = join(PROJECT_ROOT, "data/repdb-mapping.json");
const SOURCE = "REPDB";

const prisma = new PrismaClient();

function publicPathFor(repdbId: string, pose: "start" | "peak" | "main"): string | null {
  const file = `${repdbId}-${pose}.webp`;
  if (!existsSync(join(MEDIA_DIR, file))) return null;
  return `/exercise-media/repdb/${file}`;
}

async function main() {
  // data/repdb-mapping.json is keyed by OUR exercise slug, valued by the RepDB id
  // (see ACCEPTED_PROPOSALS / the final `mapping` object in map-repdb-exercises.ts).
  const mapping: Record<string, string> = JSON.parse(await readFile(MAPPING_PATH, "utf8"));

  const entries = Object.entries(mapping);
  console.log(`Loaded ${entries.length} resolved RepDB mappings from ${MAPPING_PATH}`);

  let inserted = 0;
  let updated = 0;
  const errors: string[] = [];

  for (const [slug, repdbId] of entries) {
    const exercise = await prisma.exercise.findUnique({ where: { slug }, select: { id: true } });
    if (!exercise) {
      errors.push(`${slug} -> ${repdbId}: no exercise with this slug exists`);
      continue;
    }

    // peak is the more informative still for a mid-rep exercise; main is used when the source
    // dataset only ever captured one pose for this exercise (see repdb-import-manifest.json).
    const url = publicPathFor(repdbId, "peak") ?? publicPathFor(repdbId, "main");
    if (!url) {
      errors.push(`${slug} -> ${repdbId}: no -peak.webp or -main.webp file found on disk`);
      continue;
    }
    const secondaryUrl = publicPathFor(repdbId, "start");

    const existing = await prisma.exerciseMedia.findUnique({
      where: { exerciseId_source: { exerciseId: exercise.id, source: SOURCE } },
      select: { id: true },
    });

    await prisma.exerciseMedia.upsert({
      where: { exerciseId_source: { exerciseId: exercise.id, source: SOURCE } },
      update: {
        url,
        secondaryUrl,
        sourceId: repdbId,
        sourceVersion: REPDB_RELEASE_TAG,
      },
      create: {
        exerciseId: exercise.id,
        kind: "IMAGE",
        url,
        secondaryUrl,
        source: SOURCE,
        sourceId: repdbId,
        sourceVersion: REPDB_RELEASE_TAG,
      },
    });

    if (existing) updated++;
    else inserted++;
  }

  console.log(`\nDone. inserted=${inserted} updated=${updated} errors=${errors.length}`);
  if (errors.length > 0) {
    console.log("\nErrors:");
    for (const e of errors) console.log(`  - ${e}`);
  }
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
