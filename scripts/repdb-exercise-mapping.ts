/**
 * Pure mapping from a RepDB free-tier exercise record (plus our hand-written coaching data) to an
 * Exercise row. Kept free of I/O so it can be unit tested - see
 * tests/repdb-exercise-mapping.test.ts. The script that actually writes to the database is
 * scripts/import-repdb-exercises.ts.
 *
 * RepDB supplies: name, description, step-by-step instructions, muscles, equipment, difficulty,
 * and a `variation_group`/`body_part`/`mechanic` taxonomy. It does NOT supply breathing, common
 * mistakes, safety notes, a quick cue, or the "Why this exercise?" block - those come from
 * data/repdb-exercise-coaching/*.json, one entry per imported exercise.
 */
import type {
  Difficulty,
  Equipment,
  MovementPattern,
  MuscleGroup,
  SplitCategory,
  TrackingType,
  ExerciseCategory,
} from "@prisma/client";
import { z } from "zod";
import type { RepdbExerciseRecord } from "./repdb-shared";
import { assignTrackingType } from "../src/lib/exercises/trackingType";
import { slugify } from "../src/lib/utils/slug";

export const REPDB_EXERCISE_SOURCE = "REPDB";

/** The subset of RepDB record fields the exercise import reads. */
export interface RepdbFullRecord extends RepdbExerciseRecord {
  description_en: string;
  category: string;
  force_type: string;
  mechanic: string;
  difficulty: string;
  body_part: string;
  variation_group?: string;
  instructions_en: string[];
  tips_en: string[];
  primary_muscles: string[];
  secondary_muscles?: string[];
  additional_required_equipment?: string[];
}

// ---------------------------------------------------------------------------------------------
// Which RepDB records get imported
// ---------------------------------------------------------------------------------------------

/** Individually excluded records, with the reason kept next to the decision. */
export const EXCLUDED_RECORDS: Record<string, string> = {
  "chin-tuck-hold": "posture/rehab drill for the neck - no matching muscle group or gym use case",
  "isometric-neck-side": "neck isometric - no matching muscle group or gym use case",
};

/**
 * RepDB records that are the same exercise as one we already have (checked against the images
 * and descriptions, not just names). Importing them would create duplicates in the catalog.
 * Where the RepDB image fits our exercise better than nothing, it's wired to our exercise via
 * MANUAL_MAPPINGS in map-repdb-exercises.ts instead.
 */
export const DUPLICATES_OF_EXISTING: Record<string, string> = {
  "diamond-push-ups": "diamond-push-up",
  "tricep-kickback": "triceps-kickback",
  "dumbbell-wrist-curl": "wrist-curl",
  "ball-leg-curl": "swiss-ball-leg-curl",
  "dumbbell-farmers-walk": "farmer-s-carry",
  dips: "dips-chest-focus",
  "pec-deck": "pec-deck-machine-fly",
  "reverse-curl": "reverse-barbell-curl",
  "v-bar-lat-pulldown": "close-grip-lat-pulldown",
  "bicep-curl": "dumbbell-curl",
  "tricep-pushdown": "triceps-pushdown",
  "overhead-tricep-extension": "dumbbell-overhead-triceps-extension",
  "dumbbell-tricep-extension": "dumbbell-overhead-triceps-extension",
  "machine-calf-raise": "standing-calf-raise",
  "one-arm-landmine-press": "landmine-press",
  "dumbbell-shoulder-press": "seated-dumbbell-shoulder-press",
  "rear-delt-fly": "bent-over-dumbbell-reverse-fly",
};

export type ImportDecision =
  | { kind: "import" }
  | { kind: "skip"; reason: string };

export function importDecision(record: RepdbFullRecord, alreadyMappedIds: ReadonlySet<string>): ImportDecision {
  if (alreadyMappedIds.has(record.id)) return { kind: "skip", reason: "already mapped to an existing exercise" };
  const duplicate = DUPLICATES_OF_EXISTING[record.id];
  if (duplicate) return { kind: "skip", reason: `duplicate of existing exercise "${duplicate}"` };
  const excluded = EXCLUDED_RECORDS[record.id];
  if (excluded) return { kind: "skip", reason: excluded };
  return { kind: "import" };
}

// ---------------------------------------------------------------------------------------------
// Field mapping
// ---------------------------------------------------------------------------------------------

/**
 * RepDB anatomical muscles -> our 15 training muscle groups. `null` means we have no group for
 * it (erector spinae, serratus); those are dropped rather than mislabelled - the 3D viewer
 * highlights whatever groups remain.
 */
export const MUSCLE_MAP: Record<string, MuscleGroup | null> = {
  pectoralis_major: "CHEST",
  serratus_anterior: null,
  latissimus_dorsi: "LATS",
  rhomboids: "UPPER_BACK",
  trapezius: "TRAPS",
  erector_spinae: null,
  anterior_deltoid: "FRONT_DELTS",
  lateral_deltoid: "SIDE_DELTS",
  posterior_deltoid: "REAR_DELTS",
  biceps_brachii: "BICEPS",
  brachialis: "BICEPS",
  brachioradialis: "FOREARMS",
  forearm_flexors: "FOREARMS",
  forearm_extensors: "FOREARMS",
  triceps_brachii: "TRICEPS",
  rectus_abdominis: "ABS_CORE",
  transverse_abdominis: "ABS_CORE",
  obliques: "ABS_CORE",
  quadratus_lumborum: "ABS_CORE",
  hip_flexors: "ABS_CORE",
  gluteus_maximus: "GLUTES",
  gluteus_medius: "GLUTES",
  abductors: "GLUTES",
  // No adductor group of our own - inner-thigh work is programmed on leg day alongside quads.
  adductors: "QUADS",
  quadriceps: "QUADS",
  hamstrings: "HAMSTRINGS",
  gastrocnemius: "CALVES",
  soleus: "CALVES",
};

/** RepDB `equipment` strings -> our Equipment tags. `undefined` equipment means bodyweight. */
export const EQUIPMENT_MAP: Record<string, Equipment[]> = {
  barbell: ["BARBELL"],
  dumbbell: ["DUMBBELL"],
  kettlebell: ["KETTLEBELL"],
  ez_bar: ["EZ_BAR"],
  trap_bar: ["TRAP_BAR"],
  cable: ["CABLE"],
  smith_machine: ["SMITH_MACHINE"],
  suspension_trainer: ["SUSPENSION_TRAINER"],
  resistance_band: ["RESISTANCE_BAND"],
  loop_band: ["RESISTANCE_BAND"],
  pull_up_bar: ["BODYWEIGHT"],
  dip_station: ["BODYWEIGHT"],
  flat_bench: ["BODYWEIGHT", "BENCH"],
  lat_pulldown_machine: ["CABLE"],
  dip_machine: ["MACHINE"],
  hack_squat: ["MACHINE"],
  leg_press: ["MACHINE"],
  leg_curl: ["MACHINE"],
  hip_adduction_machine: ["MACHINE"],
  bicep_curl_machine: ["MACHINE"],
  preacher_curl_machine: ["MACHINE"],
  standing_calf_raise_machine: ["MACHINE"],
  pec_deck: ["MACHINE"],
  rings: ["OTHER"],
  stability_ball: ["OTHER"],
  plyo_box: ["OTHER"],
  slam_ball: ["OTHER"],
  climbing_rope: ["OTHER"],
  sled: ["OTHER"],
  wrist_roller: ["OTHER"],
  ab_wheel: ["OTHER"],
  air_bike: ["MACHINE"],
  battle_rope: ["OTHER"],
  jump_rope: ["OTHER"],
};

const BENCH_EXTRAS = new Set(["flat_bench", "incline_bench", "decline_bench"]);

const VARIATION_GROUP_PATTERN: Record<string, MovementPattern> = {
  "bench-press": "HORIZONTAL_PUSH",
  "push-up": "HORIZONTAL_PUSH",
  dips: "HORIZONTAL_PUSH",
  "floor-press": "HORIZONTAL_PUSH",
  "overhead-press": "VERTICAL_PUSH",
  jerk: "VERTICAL_PUSH",
  row: "HORIZONTAL_PULL",
  "pull-up": "VERTICAL_PULL",
  "lat-pulldown": "VERTICAL_PULL",
  "upright-row": "VERTICAL_PULL",
  squat: "SQUAT",
  lunge: "SQUAT",
  "leg-press": "SQUAT",
  deadlift: "HIP_HINGE",
  "hip-thrust": "HIP_HINGE",
  "kettlebell-swing": "HIP_HINGE",
  clean: "HIP_HINGE",
  snatch: "HIP_HINGE",
  "back-extension": "HIP_HINGE",
  crunch: "CORE",
  plank: "CORE",
  "leg-raise": "CORE",
  "static-hold": "CORE",
  "turkish-get-up": "CORE",
};

/** Per-record corrections where RepDB's taxonomy + the heuristics below pick the wrong value. */
export interface RecordOverride {
  name?: string;
  primaryMuscle?: MuscleGroup;
  secondaryMuscles?: MuscleGroup[];
  movementPattern?: MovementPattern;
  splitCategory?: SplitCategory;
  equipment?: Equipment[];
  difficulty?: Difficulty;
  category?: ExerciseCategory;
}

const LEG_GROUPS: readonly MuscleGroup[] = ["QUADS", "GLUTES", "HAMSTRINGS", "CALVES"];
const MAX_SECONDARY_MUSCLES = 3;

/**
 * RepDB's secondary lists include stabilizers (grip on pull-ups, core bracing on lunges, traps on
 * presses, leg drive on push presses). Our hand-authored exercises list only the main assisting
 * movers, and the muscle filter matches secondary muscles too - so without this, "Abs" would list
 * lunges and "Forearms" would list deadlifts. Keeps RepDB's order (primaries first), drops
 * context-dependent stabilizers, and caps the list like the seed data does.
 */
export function trimSecondaries(
  context: { primaryMuscle: MuscleGroup; movementPattern: MovementPattern; equipment: readonly Equipment[] },
  candidates: readonly MuscleGroup[]
): MuscleGroup[] {
  const { primaryMuscle, movementPattern: pattern, equipment } = context;
  const bodyweightPress =
    pattern === "HORIZONTAL_PUSH" && equipment.some((e) => e === "BODYWEIGHT" || e === "SUSPENSION_TRAINER" || e === "OTHER");
  const upperBodyPrimary = !LEG_GROUPS.includes(primaryMuscle) && primaryMuscle !== "ABS_CORE";

  const isStabilizer = (group: MuscleGroup): boolean => {
    switch (group) {
      case "ABS_CORE":
        // Core counts only for core work, carries, and push-up-style planks (like our Push-Up).
        return !(pattern === "CORE" || pattern === "CARRY" || bodyweightPress);
      case "FOREARMS":
        // Grip - a real target only for arm work and carries.
        return !(primaryMuscle === "BICEPS" || primaryMuscle === "FOREARMS" || pattern === "CARRY");
      case "TRAPS":
        return !(["TRAPS", "SIDE_DELTS", "REAR_DELTS", "UPPER_BACK"].includes(primaryMuscle) || pattern === "HORIZONTAL_PULL" || pattern === "CARRY");
      case "REAR_DELTS":
        return !(pattern === "HORIZONTAL_PULL" || ["TRAPS", "SIDE_DELTS", "UPPER_BACK"].includes(primaryMuscle));
      case "LATS":
        return pattern === "HIP_HINGE" || pattern === "SQUAT";
      case "QUADS":
      case "GLUTES":
      case "HAMSTRINGS":
      case "CALVES":
        // Leg drive on push presses/jerks, or legs bracing a plank, isn't leg training.
        return upperBodyPrimary || primaryMuscle === "ABS_CORE";
      default:
        return false;
    }
  };

  return candidates
    .filter((group, index, all) => group !== primaryMuscle && all.indexOf(group) === index && !isStabilizer(group))
    .slice(0, MAX_SECONDARY_MUSCLES);
}

// Reviewed against the full derived table (every imported record, one line each) and matched to
// how the equivalent hand-authored exercises in prisma/seed-data are classified.
export const RECORD_OVERRIDES: Record<string, RecordOverride> = {
  // Names: disambiguate against our existing catalog.
  "decline-bench-press": { name: "Decline Dumbbell Bench Press" },
  "hip-adduction": { name: "Hip Adduction Machine" },
  "l-sit": { name: "L-Sit" },

  // Compound movements with no RepDB variation_group, which would otherwise default to ISOLATION.
  "banded-lateral-walk": { movementPattern: "ISOLATION" }, // "walk" matched the CARRY rule
  "box-jump": { movementPattern: "SQUAT", primaryMuscle: "QUADS" },
  "barbell-rear-delt-row": { movementPattern: "HORIZONTAL_PULL" },
  "kneeling-cable-row": { movementPattern: "HORIZONTAL_PULL" },
  "sled-row": { movementPattern: "HORIZONTAL_PULL" },
  "muscle-ups": { movementPattern: "VERTICAL_PULL" },
  "rope-climb": { movementPattern: "VERTICAL_PULL" },
  "kettlebell-sumo-high-pull": { movementPattern: "VERTICAL_PULL" },
  "double-kettlebell-clean": { movementPattern: "HIP_HINGE" },
  "double-kettlebell-jerk": { movementPattern: "VERTICAL_PUSH" },
  "dumbbell-push-press": { movementPattern: "VERTICAL_PUSH" },
  "smith-machine-rdl": { movementPattern: "HIP_HINGE" },
  "stability-ball-hip-bridge": { movementPattern: "HIP_HINGE" },
  "bird-dog-hold": { movementPattern: "CORE" },
  "ring-dead-hang": { movementPattern: "ISOLATION" }, // matches our Dead Hang
  "dumbbell-windmill": { movementPattern: "CORE", primaryMuscle: "ABS_CORE" }, // matches Kettlebell Windmills

  // Inverted presses are vertical pushes for the shoulders, not horizontal chest presses.
  "handstand-push-ups": { movementPattern: "VERTICAL_PUSH", primaryMuscle: "FRONT_DELTS" },
  "pike-push-ups": { movementPattern: "VERTICAL_PUSH" },

  // Squat-driven full-body lifts: classify by the lower body, like our Barbell Back Squat.
  thruster: { movementPattern: "SQUAT", primaryMuscle: "QUADS" },
  "clean-and-jerk": { primaryMuscle: "GLUTES", difficulty: "ADVANCED" },
  "dumbbell-snatch": { primaryMuscle: "GLUTES" },

  // Straight-leg hinges are hamstring-dominant, matching our Romanian Deadlift.
  "stiff-leg-deadlift": { primaryMuscle: "HAMSTRINGS" },
  "ez-bar-romanian-deadlift": { primaryMuscle: "HAMSTRINGS" },
  "banded-romanian-deadlift": { primaryMuscle: "HAMSTRINGS" },
  "banded-good-morning": { primaryMuscle: "HAMSTRINGS" },
  "kettlebell-single-leg-deadlift": { primaryMuscle: "HAMSTRINGS" },
  "one-arm-single-leg-dumbbell-romanian-deadlift": { primaryMuscle: "HAMSTRINGS" },
  "one-arm-single-leg-kettlebell-romanian-deadlift": { primaryMuscle: "HAMSTRINGS" },

  // Overhand-grip curls are forearm/brachialis work, matching our Reverse Barbell Curl.
  "db-reverse-curl": { primaryMuscle: "FOREARMS" },
  "ez-bar-reverse-curl": { primaryMuscle: "FOREARMS" },

  // Floor holds and back raises people look for under Abs/Core, like our Plank - RepDB tags them
  // erector spinae + glutes, and we have no lower-back group.
  superman: { primaryMuscle: "ABS_CORE", secondaryMuscles: ["GLUTES", "HAMSTRINGS"], movementPattern: "CORE" },
  "reverse-plank": { primaryMuscle: "ABS_CORE", secondaryMuscles: ["GLUTES", "HAMSTRINGS"], movementPattern: "CORE" },
  // RepDB files it as strength, but describes a mobility hold - it lives in the Mobility section.
  "thoracic-bridge": { primaryMuscle: "ABS_CORE", secondaryMuscles: ["GLUTES"], movementPattern: "MOBILITY", category: "MOBILITY" },

  // Hip-flexor/quad stretches: RepDB lists hip flexors first, which our taxonomy files under core.
  "bench-couch-stretch": { primaryMuscle: "QUADS" },
  "bench-bulgarian-split-stretch": { primaryMuscle: "QUADS" },

  // Leg-driven conditioning: RepDB lists hamstrings / glutes first, but the quads do most of the work.
  "air-bike": { primaryMuscle: "QUADS" },
  burpees: { primaryMuscle: "QUADS" },
  // RepDB's primaries are side delts + traps: an upper-body pull, not a leg lift.
  "muscle-snatch": { primaryMuscle: "TRAPS", secondaryMuscles: ["SIDE_DELTS", "GLUTES", "HAMSTRINGS"], movementPattern: "VERTICAL_PULL" },

  // Secondary muscles RepDB lists that are stabilizers here, not assisting movers.
  "assisted-dips": { secondaryMuscles: ["TRICEPS", "FRONT_DELTS"] }, // RepDB adds rhomboids
  "incline-dumbbell-fly": { secondaryMuscles: ["FRONT_DELTS"] }, // RepDB adds biceps
  "wrist-roller": { secondaryMuscles: [] }, // RepDB adds front delts for holding the arms out

  // Bench (or a specific station) that RepDB leaves out of `equipment`, so the "equipment I own"
  // filter is honest. Matches our Reverse Hyperextension (MACHINE) and chest-supported rows (BENCH).
  "back-extension": { equipment: ["MACHINE"] },
  "captains-chair-knee-raise": { equipment: ["BODYWEIGHT", "OTHER"] },
  "captains-chair-leg-raise": { equipment: ["BODYWEIGHT", "OTHER"] },
  "bench-pull": { equipment: ["BARBELL", "BENCH"] },
  "dumbbell-bench-pull": { equipment: ["DUMBBELL", "BENCH"] },
  "chest-supported-dumbbell-shrug": { equipment: ["DUMBBELL", "BENCH"] },
  "one-arm-kettlebell-row": { equipment: ["KETTLEBELL", "BENCH"] },

  // Full Olympic lifts and the double-bell split snatch are technical enough to be advanced,
  // whatever RepDB's rating.
  snatch: { difficulty: "ADVANCED" },
  clean: { difficulty: "ADVANCED" },
  "split-jerk": { difficulty: "ADVANCED" },
  "overhead-squat": { difficulty: "ADVANCED" },
  "double-kettlebell-dead-split-snatch": { difficulty: "ADVANCED", primaryMuscle: "GLUTES" },
};

export function mapMuscles(muscles: readonly string[] | undefined): MuscleGroup[] {
  const out: MuscleGroup[] = [];
  for (const muscle of muscles ?? []) {
    const group = MUSCLE_MAP[muscle];
    if (group === undefined) throw new Error(`Unknown RepDB muscle "${muscle}" - add it to MUSCLE_MAP`);
    if (group && !out.includes(group)) out.push(group);
  }
  return out;
}

export function mapEquipment(record: Pick<RepdbFullRecord, "equipment" | "additional_required_equipment">): Equipment[] {
  const base = record.equipment ? EQUIPMENT_MAP[record.equipment] : ["BODYWEIGHT" as const];
  if (!base) throw new Error(`Unknown RepDB equipment "${record.equipment}" - add it to EQUIPMENT_MAP`);
  const out = [...base];
  if (record.additional_required_equipment?.some((extra) => BENCH_EXTRAS.has(extra)) && !out.includes("BENCH")) {
    out.push("BENCH");
  }
  return out;
}

/**
 * Catalog section: RepDB's stretching category is Mobility; its cardio category, and strength
 * records it groups under "cardio" (the air bike), are Cardio - except the kettlebell farmer's
 * walk, a loaded carry RepDB happens to file there. Everything else is Strength.
 */
export function deriveCategory(record: RepdbFullRecord): ExerciseCategory {
  const override = RECORD_OVERRIDES[record.id]?.category;
  if (override) return override;
  if (record.category === "stretching") return "MOBILITY";
  if (record.id === "kettlebell-farmers-walk") return "STRENGTH";
  if (record.category === "cardio" || record.variation_group === "cardio") return "CARDIO";
  return "STRENGTH";
}

export function deriveMovementPattern(record: RepdbFullRecord): MovementPattern {
  const category = deriveCategory(record);
  if (category === "MOBILITY") return "MOBILITY";
  if (category === "CARDIO") return "CARDIO";
  const fromGroup = record.variation_group ? VARIATION_GROUP_PATTERN[record.variation_group] : undefined;
  if (fromGroup) return fromGroup;
  if (/walk|carry/i.test(record.name_en)) return "CARRY";
  if (record.body_part === "core") return "CORE";
  // Remaining ungrouped records are mostly single-joint accessories; the compound exceptions
  // are pinned in RECORD_OVERRIDES.
  return "ISOLATION";
}

/** Muscle groups a movement pattern is "about" - used to pick one primary out of RepDB's list. */
const PATTERN_PRIMARY_PREFERENCE: Partial<Record<MovementPattern, MuscleGroup[]>> = {
  SQUAT: ["QUADS", "GLUTES"],
  HORIZONTAL_PUSH: ["CHEST", "TRICEPS", "FRONT_DELTS"],
  VERTICAL_PUSH: ["FRONT_DELTS", "SIDE_DELTS", "TRICEPS"],
  VERTICAL_PULL: ["LATS"],
  HORIZONTAL_PULL: ["LATS", "UPPER_BACK", "REAR_DELTS"],
  CORE: ["ABS_CORE"],
};

export function choosePrimaryMuscle(pattern: MovementPattern, primaries: MuscleGroup[], secondaries: MuscleGroup[]): MuscleGroup {
  const preferred = PATTERN_PRIMARY_PREFERENCE[pattern]?.find((group) => primaries.includes(group));
  const chosen = preferred ?? primaries[0] ?? secondaries[0];
  if (!chosen) throw new Error("Record has no primary or secondary muscle our taxonomy can represent");
  return chosen;
}

export function splitForMuscle(muscle: MuscleGroup): SplitCategory {
  switch (muscle) {
    case "CHEST":
    case "FRONT_DELTS":
    case "SIDE_DELTS":
    case "TRICEPS":
      return "PUSH";
    case "LATS":
    case "UPPER_BACK":
    case "TRAPS":
    case "REAR_DELTS":
    case "BICEPS":
    case "FOREARMS":
      return "PULL";
    case "QUADS":
    case "HAMSTRINGS":
    case "GLUTES":
    case "CALVES":
      return "LEGS";
    case "ABS_CORE":
      return "OTHER";
  }
}

const DIFFICULTY_MAP: Record<string, Difficulty> = {
  beginner: "BEGINNER",
  intermediate: "INTERMEDIATE",
  advanced: "ADVANCED",
};

// A step that starts with one of these verbs is the movement itself rather than positioning.
const EXECUTION_STEP =
  /^(slowly |explosively |then |now |under control,? )?(raise|lower|press|push|pull|pike|initiate|elevate|unrack|curl|extend|drive|return|row|squat|lunge|jump|swing|rotate|lift|repeat|pause|roll|bend|continue|complete|perform|reverse|bring|crunch|kick|sit back|stand up|straighten|shrug|squeeze|slam|toss|throw|flip|dip|descend|climb|circle|snatch|clean|jerk|explode|tuck|twist|reach|sweep|retract|open|close|hop|rise|move|keep lowering|bend and)\b/i;

/**
 * RepDB instructions are one flat list: some positioning steps, then the movement. Setup is every
 * leading step before the first movement verb, clamped so both halves are non-empty. The coaching
 * file can pin the count for the rare step list the verb check misreads.
 */
export function splitInstructions(steps: readonly string[], setupStepCount?: number): { setupSteps: string[]; executionSteps: string[] } {
  let count = setupStepCount ?? steps.findIndex((step) => EXECUTION_STEP.test(step.trim()));
  // No recognizable verb: fall back to RepDB's usual shape of two positioning steps.
  if (count === -1) count = 2;
  // Longer positioning runs are cue-style steps ("Keep your body straight...") that belong with
  // the movement; only a hand-pinned count may exceed two.
  if (setupStepCount === undefined) count = Math.min(count, 2);
  count = Math.min(Math.max(count, 1), steps.length - 1);
  return { setupSteps: steps.slice(0, count), executionSteps: steps.slice(count) };
}

// ---------------------------------------------------------------------------------------------
// Coaching data (data/repdb-exercise-coaching/*.json)
// ---------------------------------------------------------------------------------------------

// Length limits mirror src/lib/validation/adminExercise.ts, so every imported exercise can be
// opened and saved in the admin editor without tripping validation.
export const coachingEntrySchema = z
  .object({
    quickCue: z.string().trim().min(1).max(200),
    breathing: z.string().trim().min(1).max(300),
    // Minimum lengths reject note-style fragments ("Rounding.") - every item should read as a
    // complete coaching sentence, like the hand-authored exercises in prisma/seed-data.
    commonMistakes: z.array(z.string().trim().min(18)).min(2).max(5),
    safetyNotes: z.array(z.string().trim().min(25)).min(1).max(4),
    bestFor: z.string().trim().min(10).max(200),
    whyUseIt: z.array(z.string().trim().min(18)).min(2).max(4),
    programmingContext: z.string().trim().min(1).max(200),
    setupStepCount: z.number().int().min(1).max(4).optional(),
  })
  .strict();

export type CoachingEntry = z.infer<typeof coachingEntrySchema>;

export const coachingFileSchema = z.record(z.string(), coachingEntrySchema);

// ---------------------------------------------------------------------------------------------
// Record -> Exercise row
// ---------------------------------------------------------------------------------------------

export interface MappedExercise {
  name: string;
  description: string;
  primaryMuscle: MuscleGroup;
  secondaryMuscles: MuscleGroup[];
  splitCategory: SplitCategory;
  category: ExerciseCategory;
  movementPattern: MovementPattern;
  equipment: Equipment[];
  trackingType: TrackingType;
  difficulty: Difficulty;
  quickCue: string;
  setupSteps: string[];
  executionSteps: string[];
  breathing: string;
  commonMistakes: string[];
  safetyNotes: string[];
  bestFor: string;
  whyUseIt: string[];
  programmingContext: string;
}

/** Derives the structural fields (no coaching text) - also used to review the mapping table. */
export function mapStructure(record: RepdbFullRecord) {
  const override = RECORD_OVERRIDES[record.id] ?? {};
  const category = deriveCategory(record);
  const movementPattern = override.movementPattern ?? deriveMovementPattern(record);
  const primaries = mapMuscles(record.primary_muscles);
  const secondaries = mapMuscles(record.secondary_muscles);
  const primaryMuscle = override.primaryMuscle ?? choosePrimaryMuscle(movementPattern, primaries, secondaries);
  const equipment = override.equipment ?? mapEquipment(record);
  const secondaryMuscles =
    override.secondaryMuscles ??
    trimSecondaries({ primaryMuscle, movementPattern, equipment }, [...primaries, ...secondaries]);
  const difficulty = override.difficulty ?? DIFFICULTY_MAP[record.difficulty];
  if (!difficulty) throw new Error(`Unknown RepDB difficulty "${record.difficulty}"`);

  const name = override.name ?? record.name_en;

  return {
    name,
    primaryMuscle,
    secondaryMuscles,
    // Push/Pull/Legs only describes strength work.
    splitCategory: override.splitCategory ?? (category === "STRENGTH" ? splitForMuscle(primaryMuscle) : "OTHER"),
    category,
    movementPattern,
    equipment,
    trackingType: assignTrackingType({ slug: slugify(name), equipment, category }),
    difficulty,
  };
}

export function mapRecord(record: RepdbFullRecord, coaching: CoachingEntry): MappedExercise {
  const { setupSteps, executionSteps } = splitInstructions(record.instructions_en, coaching.setupStepCount);
  if (setupSteps.length === 0 || executionSteps.length === 0) {
    throw new Error(`${record.id}: instructions could not be split into setup + execution steps`);
  }
  return {
    ...mapStructure(record),
    description: record.description_en,
    quickCue: coaching.quickCue,
    setupSteps,
    executionSteps,
    breathing: coaching.breathing,
    commonMistakes: coaching.commonMistakes,
    safetyNotes: coaching.safetyNotes,
    bestFor: coaching.bestFor,
    whyUseIt: coaching.whyUseIt,
    programmingContext: coaching.programmingContext,
  };
}
