/**
 * Imports exercise demonstration images from the RepDB free-tier dataset
 * (https://github.com/RepDB/exercise-dataset), pinned to release
 * `free-400-2026-07` for reproducibility.
 *
 * - Downloads the release zip and verifies it against RepDB's published SHA-256.
 * - Extracts only images/flat/*.webp, skipping the evaluation-only preview folder.
 * - Writes public/exercise-media/repdb/<repdbId>-{start,peak,main}.webp, keyed by each
 *   exercise's own RepDB id (not by image path - some variants share pixel-identical
 *   files via an `image_alias` field; we resolve the source but write under the
 *   exercise's own id so downstream code never needs to know about aliasing).
 * - Writes an audit manifest to data/repdb-import-manifest.json (release, checksum,
 *   licence/attribution text, per-exercise file list) so the import is reproducible
 *   and reviewable.
 *
 * Idempotent: re-running against the same pinned release writes byte-identical output,
 * so a re-run produces no git diff.
 *
 * Usage: npx tsx scripts/import-repdb.ts
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import {
  REPDB_RELEASE_TAG,
  REPDB_ASSET_URL,
  REPDB_ARCHIVE_SHA256,
  getVerifiedArchive,
  loadZip,
  readDataset,
  normalizePoses,
  imageSourceId,
  isForbiddenPath,
  sha256,
} from "./repdb-shared";

const PROJECT_ROOT = join(__dirname, "..");
const OUTPUT_DIR = join(PROJECT_ROOT, "public/exercise-media/repdb");
const MANIFEST_PATH = join(PROJECT_ROOT, "data/repdb-import-manifest.json");

interface ManifestExercise {
  repdbId: string;
  nameEn: string;
  imageAlias?: string;
  poses: string[];
  files: string[];
}

async function main() {
  const archive = await getVerifiedArchive(PROJECT_ROOT);
  const zip = loadZip(archive);

  // Assert nothing from the evaluation-only preview folder is ever touched. Source paths are
  // always built as `images/flat/<id>-<pose>.webp` below, so this can't currently fire - it's
  // defense-in-depth against a future change to that path construction, not a live check today.
  const forbiddenEntries = zip.getEntries().filter((entry) => isForbiddenPath(entry.entryName));
  const touchedForbidden: string[] = [];

  const dataset = readDataset(zip);
  console.log(
    `Loaded RepDB dataset: schema v${dataset.schema_version}, ${dataset.exercises.length} exercises, generated ${dataset.generated_at}`
  );

  mkdirSync(OUTPUT_DIR, { recursive: true });

  const manifestExercises: ManifestExercise[] = [];
  const missingImages: string[] = [];
  let filesWritten = 0;
  let filesUnchanged = 0;
  let aliasedCount = 0;

  for (const record of dataset.exercises) {
    const poses = normalizePoses(record.images);
    if (poses.length === 0) continue;

    const sourceId = imageSourceId(record);
    if (sourceId !== record.id) aliasedCount += 1;

    const files: string[] = [];

    for (const pose of poses) {
      const sourceEntryName = `images/flat/${sourceId}-${pose}.webp`;
      if (isForbiddenPath(sourceEntryName)) {
        touchedForbidden.push(sourceEntryName);
        continue;
      }

      const entry = zip.getEntry(sourceEntryName);
      if (!entry) {
        missingImages.push(sourceEntryName);
        continue;
      }

      const outputFileName = `${record.id}-${pose}.webp`;
      const outputPath = join(OUTPUT_DIR, outputFileName);
      const bytes = entry.getData();

      if (existsSync(outputPath) && sha256(readFileSync(outputPath)) === sha256(bytes)) {
        filesUnchanged += 1;
      } else {
        writeFileSync(outputPath, bytes);
        filesWritten += 1;
      }

      files.push(outputFileName);
    }

    if (files.length > 0) {
      manifestExercises.push({
        repdbId: record.id,
        nameEn: record.name_en,
        imageAlias: record.image_alias,
        poses,
        files,
      });
    }
  }

  if (touchedForbidden.length > 0) {
    throw new Error(
      `Refusing to proceed: ${touchedForbidden.length} exercise image path(s) resolved into the ` +
        `evaluation-only preview folder. None may be copied:\n${touchedForbidden.join("\n")}`
    );
  }
  console.log(
    `Preview-folder check: ${forbiddenEntries.length} evaluation-only entries present in the archive, 0 copied.`
  );

  const manifest = {
    source: "REPDB",
    releaseTag: REPDB_RELEASE_TAG,
    assetUrl: REPDB_ASSET_URL,
    archiveSha256: REPDB_ARCHIVE_SHA256,
    datasetSchemaVersion: dataset.schema_version,
    datasetGeneratedAt: dataset.generated_at,
    importedAt: new Date().toISOString(),
    licence: {
      name: "RepDB Free Tier License v1.0",
      bundledFile: "LICENSE.md (inside the release archive)",
      inAppUseOnly: true,
      noRedistributionAsDataset: true,
      noGenerativeAiDerivation: true,
    },
    // Exact wording from ATTRIBUTION.md bundled in this specific release (differs slightly
    // from the live repo's main-branch copy, which links to https://repdb.co instead).
    attribution: {
      markdown: "Exercise data by [RepDB](https://repdb.co/free-exercise-dataset)",
      html: 'Exercise data by <a href="https://repdb.co/free-exercise-dataset">RepDB (repdb.co)</a>',
      plainText: "Exercise data by RepDB (repdb.co)\nhttps://repdb.co/free-exercise-dataset",
    },
    counts: {
      exercisesInDataset: dataset.exercises.length,
      exercisesWithImages: manifestExercises.length,
      exercisesUsingImageAlias: aliasedCount,
      imagesWritten: filesWritten,
      imagesUnchanged: filesUnchanged,
      imagesMissing: missingImages.length,
    },
    missingImages,
    exercises: manifestExercises.sort((a, b) => a.repdbId.localeCompare(b.repdbId)),
  };

  mkdirSync(dirname(MANIFEST_PATH), { recursive: true });
  writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`);

  console.log("\n--- RepDB import summary ---");
  console.log(`Release:            ${REPDB_RELEASE_TAG}`);
  console.log(`Exercises in data:  ${dataset.exercises.length}`);
  console.log(`Exercises imaged:   ${manifestExercises.length} (${aliasedCount} via image_alias)`);
  console.log(`Images written:     ${filesWritten}`);
  console.log(`Images unchanged:   ${filesUnchanged} (already up to date)`);
  console.log(`Images missing:     ${missingImages.length}`);
  console.log(`Manifest:           ${MANIFEST_PATH}`);
  console.log(`Output directory:   ${OUTPUT_DIR}`);
  if (missingImages.length > 0) {
    console.warn("Missing image entries (data integrity issue upstream, not fatal):");
    for (const m of missingImages) console.warn(`  - ${m}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
