/**
 * Shared constants and helpers for the RepDB import (import-repdb.ts) and
 * mapping (map-repdb-exercises.ts) scripts. Pinning these in one place keeps
 * both scripts pointed at the exact same release.
 *
 * Source: https://github.com/RepDB/exercise-dataset (free tier).
 * Licence: RepDB Free Tier License v1.0 - see data/repdb-import-manifest.json
 * (written by import-repdb.ts) for the exact bundled LICENSE.md/ATTRIBUTION.md
 * text captured at import time, and THIRD_PARTY_NOTICES.md at the repo root.
 */
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import AdmZip from "adm-zip";

export const REPDB_RELEASE_TAG = "free-400-2026-07";
export const REPDB_ASSET_URL =
  "https://github.com/RepDB/exercise-dataset/releases/download/free-400-2026-07/repdb-free.zip";
// Published by RepDB itself in the GitHub release notes for this tag - verified against the
// downloaded archive on every run so a corrupted or tampered download fails loudly.
export const REPDB_ARCHIVE_SHA256 =
  "cc442d46ed71a69ce49ddd0f39bb7792d15fa3dabe89d12c7d86ff6e5d7caf98";
export const REPDB_CACHE_ZIP_PATH = ".cache/repdb/repdb-free.zip";

// Evaluation-only paid-tier preview folder (named `upgrade-samples/` in this release; the
// live repo README calls the equivalent folder `premium-samples/` - the name has changed
// between the live main branch and this pinned release, so we match on either).
export const REPDB_FORBIDDEN_PREFIXES = ["upgrade-samples/", "premium-samples/"];

export type RepdbImagePoses = string[];

export interface RepdbExerciseRecord {
  id: string;
  name_en: string;
  image_alias?: string;
  equipment?: string;
  images?: {
    // Observed shape in the pinned free-400-2026-07 release: an array of pose names present,
    // e.g. ["start", "peak"] or ["main"]. Handled defensively in case a future re-pin reverts
    // to the object shape documented in the live repo README: { start, peak } or { main }.
    flat?: RepdbImagePoses | Record<string, string>;
  };
  [key: string]: unknown;
}

export interface RepdbDataset {
  schema_version: number;
  generated_at: string;
  source: string;
  exercises: RepdbExerciseRecord[];
}

const KNOWN_POSES = new Set(["start", "peak", "main"]);

/** Normalizes the two possible `images.flat` shapes into a flat list of pose names. */
export function normalizePoses(images: RepdbExerciseRecord["images"]): RepdbImagePoses {
  const flat = images?.flat;
  if (!flat) return [];
  const poses = Array.isArray(flat) ? flat : Object.keys(flat);
  return poses.filter((pose) => KNOWN_POSES.has(pose));
}

/** The RepDB id whose image files this exercise's poses actually live under. */
export function imageSourceId(record: RepdbExerciseRecord): string {
  return record.image_alias ?? record.id;
}

export function sha256(buffer: Buffer): string {
  return createHash("sha256").update(buffer).digest("hex");
}

/** Downloads (or reuses a checksum-verified cache of) the pinned RepDB release zip. */
export async function getVerifiedArchive(projectRoot: string): Promise<Buffer> {
  const cachePath = join(projectRoot, REPDB_CACHE_ZIP_PATH);

  if (existsSync(cachePath)) {
    const cached = readFileSync(cachePath);
    if (sha256(cached) === REPDB_ARCHIVE_SHA256) {
      console.log(`Using cached archive (checksum verified): ${cachePath}`);
      return cached;
    }
    console.warn("Cached archive checksum mismatch - re-downloading.");
  }

  console.log(`Downloading ${REPDB_ASSET_URL} ...`);
  const response = await fetch(REPDB_ASSET_URL);
  if (!response.ok) {
    throw new Error(`Failed to download RepDB release archive: HTTP ${response.status}`);
  }
  const buffer = Buffer.from(await response.arrayBuffer());

  const actual = sha256(buffer);
  if (actual !== REPDB_ARCHIVE_SHA256) {
    throw new Error(
      `RepDB archive checksum mismatch for release ${REPDB_RELEASE_TAG}.\n` +
        `  expected: ${REPDB_ARCHIVE_SHA256}\n  actual:   ${actual}\n` +
        "Refusing to import a dataset that doesn't match the pinned, published checksum."
    );
  }

  mkdirSync(dirname(cachePath), { recursive: true });
  writeFileSync(cachePath, buffer);
  console.log(`Downloaded and verified archive (SHA-256 ${actual}), cached at ${cachePath}`);
  return buffer;
}

export function loadZip(buffer: Buffer): AdmZip {
  return new AdmZip(buffer);
}

/** Reads and JSON-parses the combined English dataset file from the archive. */
export function readDataset(zip: AdmZip): RepdbDataset {
  const entry = zip.getEntry("free.json");
  if (!entry) throw new Error("free.json not found in RepDB archive - unexpected archive layout.");
  return JSON.parse(zip.readAsText(entry, "utf8")) as RepdbDataset;
}

export function isForbiddenPath(entryName: string): boolean {
  return REPDB_FORBIDDEN_PREFIXES.some((prefix) => entryName.startsWith(prefix));
}

// Our `Equipment` enum (prisma/schema.prisma) mapped to the RepDB `equipment` string families
// that plausibly depict it. Used to catch matches that score well on name similarity but show
// the wrong apparatus (e.g. a dumbbell wrist curl matched to a cable wrist curl image).
const EQUIPMENT_FAMILIES: Record<string, (repdbEquipment: string) => boolean> = {
  BARBELL: (e) => e === "barbell",
  DUMBBELL: (e) => e === "dumbbell",
  CABLE: (e) => e === "cable",
  SMITH_MACHINE: (e) => e === "smith_machine",
  BODYWEIGHT: (e) => e === "bodyweight" || e === "pull_up_bar" || e === "dip_bars" || e === "",
  MACHINE: (e) => e.includes("machine") || e === "hack_squat" || e === "leg_press",
  RESISTANCE_BAND: (e) => e.includes("band"),
};
// BENCH/OTHER carry no apparatus information on their own (a bench is a support, not what's
// being lifted; OTHER is a catch-all) - excluded from EQUIPMENT_FAMILIES so they can't silently
// wildcard-pass a `.some()` check when paired with a real, contradicting tag like DUMBBELL.
const UNINFORMATIVE_TAGS = new Set(["BENCH", "OTHER"]);

/** True if any of our exercise's equipment tags plausibly matches the RepDB record's equipment
 * string. RepDB's `equipment` field is absent for many bodyweight/stretch entries, and our own
 * BENCH/OTHER tags carry no apparatus signal - both treated as a wildcard rather than a
 * mismatch, but only when no *informative* tag is present to contradict the candidate. */
export function equipmentCompatible(ourEquipment: string[], repdbEquipment: string | undefined): boolean {
  const repdbEq = (repdbEquipment ?? "").toLowerCase();
  if (!repdbEq) return true;
  const informative = ourEquipment.filter((tag) => !UNINFORMATIVE_TAGS.has(tag));
  if (informative.length === 0) return true;
  return informative.some((tag) => (EQUIPMENT_FAMILIES[tag] ?? (() => true))(repdbEq));
}
