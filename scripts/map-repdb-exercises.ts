/**
 * Builds the human-reviewed mapping from our exercise slugs to RepDB exercise ids.
 *
 * - Exact slug/name matches are auto-accepted into data/repdb-mapping.json.
 * - Everything else is a PROPOSAL with a confidence score, written to
 *   data/repdb-mapping-review.md for human review. Nothing here is auto-accepted -
 *   a wrong match puts the wrong exercise's picture on a card, which is worse than
 *   no picture. Wire proposals into data/repdb-mapping.json by hand after checking
 *   the image actually matches the exercise.
 *
 * Requires scripts/import-repdb.ts to have been run at least once (reuses its
 * checksum-verified cached archive; will download it if the cache is empty).
 *
 * Usage: npx tsx scripts/map-repdb-exercises.ts
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { allExercises } from "../prisma/seed-data";
import { slugify } from "../src/lib/utils/slug";
import {
  getVerifiedArchive,
  loadZip,
  readDataset,
  normalizePoses,
  equipmentCompatible,
  type RepdbExerciseRecord,
} from "./repdb-shared";
import { DUPLICATES_OF_EXISTING } from "./repdb-exercise-mapping";

const PROJECT_ROOT = join(__dirname, "..");
const MAPPING_PATH = join(PROJECT_ROOT, "data/repdb-mapping.json");
const REVIEW_PATH = join(PROJECT_ROOT, "data/repdb-mapping-review.md");

// Below this Dice-coefficient score on normalized exercise names, a candidate isn't even
// worth surfacing as a proposal - there's no plausible relationship to review.
const PROPOSAL_FLOOR = 0.35;

// Human review decisions on the >=0.7 "high confidence" band, captured here (rather than only
// in the one-off merge) so a re-run of this script - e.g. after a release re-pin - reproduces
// the same accept/reject calls instead of losing them. Add to these as more proposals are
// reviewed; nothing else in this file writes to data/repdb-mapping.json.
const ACCEPTED_PROPOSALS: Record<string, string> = {
  "skull-crushers": "skull-crusher",
  "hip-abduction-machine": "hip-abduction",
  "dumbbell-chest-supported-row": "chest-supported-db-row",
  "chin-up": "chin-ups",
  "step-up": "step-ups",
  "overhead-barbell-press": "ohp",
  "barbell-bent-over-row": "barbell-row",
  "cable-rope-hammer-curl": "cable-hammer-curl",
  "incline-barbell-press": "incline-bench-press",
  "decline-barbell-press": "decline-bench-press-barbell",
  "dumbbell-overhead-triceps-extension": "single-arm-dumbbell-overhead-tricep-extension",
  "leaning-cable-lateral-raise": "cable-lateral-raise",
  "plate-pinch-hold": "plate-pinch",
  "bent-over-dumbbell-reverse-fly": "dumbbell-reverse-fly",
  "v-up": "v-ups",
  "dumbbell-curl": "seated-dumbbell-curl",
  "triceps-pushdown": "v-bar-tricep-pushdown",
  "assisted-pull-up-machine": "assisted-pull-ups",
  "seated-cable-row": "wide-grip-seated-cable-row",
  "wide-grip-lat-pulldown": "lat-pulldown",
  "hack-squat-machine": "hack-squat",
};

const REJECTED_PROPOSALS: Record<string, { repdbId: string; reason: string }> = {
  "kneeling-cable-pulldown": { repdbId: "kneeling-cable-row", reason: "different movement (pulldown vs. row), not just a variant" },
  "machine-y-raise": { repdbId: "machine-calf-raise", reason: "unrelated exercise - matched on shared word \"machine\" only" },
  "reverse-barbell-curl": { repdbId: "barbell-curl", reason: "loses the defining reverse grip the exercise is named for" },
  "smith-machine-hip-thrust": { repdbId: "smith-machine-shrug", reason: "unrelated exercise - matched on shared \"smith machine\" phrase only" },
  "plate-front-raise": { repdbId: "cable-front-raise", reason: "equipment mismatch (plate vs. cable) not caught by the equipment check, since our OTHER tag can't be verified" },
};

// Pairs picked by hand from the whole RepDB catalog (not from the top-3 similarity candidates),
// after viewing the image: the name scoring never surfaced these because the names differ
// ("Pec Deck" vs. "Pec Deck Machine Fly", "Reverse Curl" vs. "Reverse Barbell Curl"). Each pair
// must also be listed in DUPLICATES_OF_EXISTING (repdb-exercise-mapping.ts), which keeps the
// exercise import from creating a second copy of the same exercise.
const MANUAL_MAPPINGS: Record<string, string> = {
  "close-grip-lat-pulldown": "v-bar-lat-pulldown",
  "diamond-push-up": "diamond-push-ups",
  "dips-chest-focus": "dips",
  "farmer-s-carry": "dumbbell-farmers-walk",
  "pec-deck-machine-fly": "pec-deck",
  "reverse-barbell-curl": "reverse-curl",
  "swiss-ball-leg-curl": "ball-leg-curl",
  "triceps-kickback": "tricep-kickback",
  "wrist-curl": "dumbbell-wrist-curl",
};

function normalizeName(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function bigrams(s: string): string[] {
  const packed = normalizeName(s).replace(/ /g, "");
  const grams: string[] = [];
  for (let i = 0; i < packed.length - 1; i++) grams.push(packed.slice(i, i + 2));
  return grams;
}

/** Sorensen-Dice coefficient over character bigrams - simple, dependency-free, and robust
 * to word reordering / pluralization for short exercise-name strings. */
function similarity(a: string, b: string): number {
  const ga = bigrams(a);
  const gb = bigrams(b);
  if (ga.length === 0 || gb.length === 0) return ga.length === gb.length ? 1 : 0;
  const counts = new Map<string, number>();
  for (const g of gb) counts.set(g, (counts.get(g) ?? 0) + 1);
  let matches = 0;
  for (const g of ga) {
    const remaining = counts.get(g) ?? 0;
    if (remaining > 0) {
      matches += 1;
      counts.set(g, remaining - 1);
    }
  }
  return (2 * matches) / (ga.length + gb.length);
}

interface Candidate {
  repdbId: string;
  repdbName: string;
  score: number;
  equipmentMismatch: boolean;
}

interface ExactMatch {
  ourSlug: string;
  ourName: string;
  repdbId: string;
  repdbName: string;
  matchedOn: "slug" | "name";
}

interface Proposal {
  ourSlug: string;
  ourName: string;
  candidates: Candidate[];
}

async function main() {
  const archive = await getVerifiedArchive(PROJECT_ROOT);
  const zip = loadZip(archive);
  const dataset = readDataset(zip);

  const repdbRecords = dataset.exercises.filter((record) => normalizePoses(record.images).length > 0);
  console.log(`RepDB records with images: ${repdbRecords.length} / ${dataset.exercises.length}`);

  const byRepdbId = new Map<string, RepdbExerciseRecord>(repdbRecords.map((r) => [r.id, r]));
  const byRepdbNameSlug = new Map<string, RepdbExerciseRecord>(
    repdbRecords.map((r) => [slugify(r.name_en), r])
  );

  const exact: ExactMatch[] = [];
  const proposals: Proposal[] = [];
  const unmatched: { ourSlug: string; ourName: string; bestScore: number | null }[] = [];

  const seen = new Set<string>();
  for (const def of allExercises) {
    const ourSlug = slugify(def.name);
    if (seen.has(ourSlug)) continue; // duplicate exercise names shouldn't happen, but don't double-count if they do
    seen.add(ourSlug);

    const bySlug = byRepdbId.get(ourSlug);
    const byNameSlug = byRepdbNameSlug.get(ourSlug);
    const exactHit = bySlug ?? byNameSlug;

    if (exactHit) {
      exact.push({
        ourSlug,
        ourName: def.name,
        repdbId: exactHit.id,
        repdbName: exactHit.name_en,
        matchedOn: bySlug ? "slug" : "name",
      });
      continue;
    }

    // Name similarity alone can't tell "Wrist Curl" (dumbbell) from "Cable Wrist Curl" - both
    // score high on shared words. Cross-check against our own `equipment` tags and demote
    // (rather than discard outright) candidates showing the wrong apparatus, so a same-name
    // equipment-correct variant elsewhere in the top-3 can surface instead.
    const scored: Candidate[] = repdbRecords
      .map((r) => {
        const rawScore = similarity(def.name, r.name_en);
        const equipmentMismatch = !equipmentCompatible(def.equipment, r.equipment);
        const score = equipmentMismatch ? rawScore * 0.6 : rawScore;
        return { repdbId: r.id, repdbName: r.name_en, score, equipmentMismatch };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3);

    const best = scored[0];
    if (best && best.score >= PROPOSAL_FLOOR) {
      proposals.push({ ourSlug, ourName: def.name, candidates: scored.filter((c) => c.score >= PROPOSAL_FLOOR) });
    } else {
      unmatched.push({ ourSlug, ourName: def.name, bestScore: best?.score ?? null });
    }
  }

  // Validate the curated decisions above still point at a real top candidate - if the scoring
  // changes on a future release re-pin and a slug's top candidate moves, fail loudly rather than
  // silently accept/reject the wrong thing.
  const proposalsBySlug = new Map(proposals.map((p) => [p.ourSlug, p]));
  for (const [ourSlug, repdbId] of Object.entries(ACCEPTED_PROPOSALS)) {
    const top = proposalsBySlug.get(ourSlug)?.candidates[0];
    if (top?.repdbId !== repdbId) {
      throw new Error(
        `ACCEPTED_PROPOSALS["${ourSlug}"] = "${repdbId}" no longer matches the top-scored candidate ` +
          `(${top ? `now "${top.repdbId}"` : "no longer a proposal at all"}). Re-review and update the curated list.`
      );
    }
  }
  for (const [ourSlug, { repdbId }] of Object.entries(REJECTED_PROPOSALS)) {
    const top = proposalsBySlug.get(ourSlug)?.candidates[0];
    if (top?.repdbId !== repdbId) {
      throw new Error(
        `REJECTED_PROPOSALS["${ourSlug}"] = "${repdbId}" no longer matches the top-scored candidate ` +
          `(${top ? `now "${top.repdbId}"` : "no longer a proposal at all"}). Re-review and update the curated list.`
      );
    }
  }

  const exactSlugs = new Set(exact.map((m) => m.ourSlug));
  for (const [ourSlug, repdbId] of Object.entries(MANUAL_MAPPINGS)) {
    if (!seen.has(ourSlug)) throw new Error(`MANUAL_MAPPINGS["${ourSlug}"]: no exercise with this slug`);
    if (!byRepdbId.has(repdbId)) throw new Error(`MANUAL_MAPPINGS["${ourSlug}"]: unknown RepDB id "${repdbId}"`);
    if (exactSlugs.has(ourSlug) || ourSlug in ACCEPTED_PROPOSALS) {
      throw new Error(`MANUAL_MAPPINGS["${ourSlug}"]: already mapped by an exact match or accepted proposal`);
    }
    if (DUPLICATES_OF_EXISTING[repdbId] !== ourSlug) {
      throw new Error(`MANUAL_MAPPINGS["${ourSlug}"] = "${repdbId}" must also be listed in DUPLICATES_OF_EXISTING`);
    }
  }

  // --- data/repdb-mapping.json: exact matches + human-accepted proposals + manual picks ---
  const mapping = Object.fromEntries(
    [
      ...exact.map((m) => [m.ourSlug, m.repdbId] as const),
      ...Object.entries(ACCEPTED_PROPOSALS),
      ...Object.entries(MANUAL_MAPPINGS),
    ].sort(([a], [b]) => a.localeCompare(b))
  );
  mkdirSync(dirname(MAPPING_PATH), { recursive: true });
  writeFileSync(MAPPING_PATH, `${JSON.stringify(mapping, null, 2)}\n`);

  const pendingProposals = proposals.filter(
    (p) => !(p.ourSlug in ACCEPTED_PROPOSALS) && !(p.ourSlug in REJECTED_PROPOSALS) && !(p.ourSlug in MANUAL_MAPPINGS)
  );

  // --- data/repdb-mapping-review.md: human review of proposals + unmatched ---
  const lines: string[] = [];
  lines.push("# RepDB exercise mapping - review");
  lines.push("");
  lines.push(
    `Generated ${new Date().toISOString()} against release \`free-400-2026-07\` (400 RepDB exercises, ${repdbRecords.length} with images).`
  );
  lines.push("");
  lines.push(
    `Our exercise library: **${allExercises.length}** exercises. Exact matches: **${exact.length}**. ` +
      `Accepted proposals: **${Object.keys(ACCEPTED_PROPOSALS).length}**. Manual mappings: **${Object.keys(MANUAL_MAPPINGS).length}**. ` +
      `Rejected proposals: **${Object.keys(REJECTED_PROPOSALS).length}**. ` +
      `Still pending review: **${pendingProposals.length}**. No plausible match: **${unmatched.length}**.`
  );
  lines.push("");
  lines.push(
    "Exact matches and accepted proposals are already written to `data/repdb-mapping.json`. " +
      "Pending proposals below still need a human decision - **nothing pending is wired into the app yet.**"
  );
  lines.push("");
  lines.push("## How to accept a proposal");
  lines.push("");
  lines.push(
    "Open the candidate's image at `public/exercise-media/repdb/<repdbId>-peak.webp` (or `-main.webp`), " +
      "confirm it actually shows our exercise, then add it to `ACCEPTED_PROPOSALS` in " +
      "`scripts/map-repdb-exercises.ts` and re-run the script (keeps the decision reproducible on re-runs)."
  );
  lines.push("");
  const exactTargets = new Set(exact.map((m) => m.repdbId));

  lines.push(`## Accepted (${Object.keys(ACCEPTED_PROPOSALS).length})`);
  lines.push("");
  for (const [ourSlug, repdbId] of Object.entries(ACCEPTED_PROPOSALS).sort()) {
    const top = proposalsBySlug.get(ourSlug)?.candidates[0];
    lines.push(`- \`${ourSlug}\` -> \`${repdbId}\` (score ${top?.score.toFixed(2)})`);
  }
  lines.push("");
  lines.push(`## Manual mappings (${Object.keys(MANUAL_MAPPINGS).length})`);
  lines.push("");
  lines.push("Picked by hand from the full RepDB catalog after viewing the image; the name scoring missed them.");
  lines.push("");
  for (const [ourSlug, repdbId] of Object.entries(MANUAL_MAPPINGS).sort()) {
    lines.push(`- \`${ourSlug}\` -> \`${repdbId}\``);
  }
  lines.push("");
  lines.push(`## Rejected (${Object.keys(REJECTED_PROPOSALS).length})`);
  lines.push("");
  lines.push("Scored >= 0.7 but wrong on inspection - kept out of `data/repdb-mapping.json`.");
  lines.push("");
  for (const [ourSlug, { repdbId, reason }] of Object.entries(REJECTED_PROPOSALS).sort()) {
    lines.push(`- \`${ourSlug}\` -> \`${repdbId}\`: ${reason}`);
  }
  lines.push("");

  lines.push(`## Pending proposals (${pendingProposals.length})`);
  lines.push("");
  lines.push(
    "Scores are demoted 40% when the candidate's RepDB `equipment` field doesn't match any of " +
      "our exercise's `equipment` tags (⚠ equip below) - a same-name candidate can still score " +
      "high on text alone while showing the wrong apparatus. Demotion can surface a better-fitting " +
      "candidate elsewhere in the top-3, but it's not a substitute for looking at the image. " +
      "Movement-pattern mismatches (e.g. a pulldown matched to a row) aren't caught by any automated " +
      "signal here - only the image and a human catch those."
  );
  lines.push("");
  lines.push("| Our exercise | Our slug | Candidate (score) |");
  lines.push("|---|---|---|");
  for (const p of pendingProposals.sort((a, b) => b.candidates[0].score - a.candidates[0].score)) {
    const candidateCol = p.candidates
      .map((c) => {
        const warnings = [
          c.equipmentMismatch ? "⚠ equip" : null,
          exactTargets.has(c.repdbId) ? "⚠ already used by an exact match" : null,
        ].filter(Boolean);
        const warningText = warnings.length ? ` ${warnings.join(", ")}` : "";
        return `${c.repdbName} \`${c.repdbId}\` (${c.score.toFixed(2)}${warningText})`;
      })
      .join("<br>");
    lines.push(`| ${p.ourName} | \`${p.ourSlug}\` | ${candidateCol} |`);
  }
  lines.push("");
  lines.push(`## No plausible match (${unmatched.length})`);
  lines.push("");
  lines.push("These exercises have no RepDB candidate scoring above the proposal floor. They'll keep the");
  lines.push("existing gradient + icon fallback.");
  lines.push("");
  lines.push("| Our exercise | Our slug | Best score seen |");
  lines.push("|---|---|---|");
  for (const u of unmatched.sort((a, b) => a.ourName.localeCompare(b.ourName))) {
    lines.push(`| ${u.ourName} | \`${u.ourSlug}\` | ${u.bestScore === null ? "n/a" : u.bestScore.toFixed(2)} |`);
  }
  lines.push("");

  mkdirSync(dirname(REVIEW_PATH), { recursive: true });
  writeFileSync(REVIEW_PATH, `${lines.join("\n")}\n`);

  console.log("\n--- RepDB mapping summary ---");
  console.log(`Exact:            ${exact.length}`);
  console.log(`Accepted:         ${Object.keys(ACCEPTED_PROPOSALS).length}`);
  console.log(`Manual:           ${Object.keys(MANUAL_MAPPINGS).length}`);
  console.log(`Rejected:         ${Object.keys(REJECTED_PROPOSALS).length}`);
  console.log(`Pending review:   ${pendingProposals.length}`);
  console.log(`No plausible match: ${unmatched.length}`);
  console.log(`Mapping written to (${Object.keys(mapping).length} total): ${MAPPING_PATH}`);
  console.log(`Review written to:  ${REVIEW_PATH}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
