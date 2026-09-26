import { describe, expect, it } from "vitest";
import { allExercises } from "../prisma/seed-data";
import { slugify } from "../src/lib/utils/slug";
import { loadCoaching } from "../scripts/import-repdb-exercises";
import {
  DUPLICATES_OF_EXISTING,
  EXCLUDED_RECORDS,
  RECORD_OVERRIDES,
  coachingEntrySchema,
  importDecision,
  mapEquipment,
  mapMuscles,
  mapRecord,
  mapStructure,
  splitInstructions,
  trimSecondaries,
  deriveCategory,
  type RepdbFullRecord,
} from "../scripts/repdb-exercise-mapping";

function record(overrides: Partial<RepdbFullRecord> = {}): RepdbFullRecord {
  return {
    id: "test-row",
    name_en: "Test Row",
    description_en: "A test row.",
    category: "strength",
    force_type: "pull",
    mechanic: "compound",
    difficulty: "intermediate",
    equipment: "dumbbell",
    body_part: "back",
    variation_group: "row",
    instructions_en: [
      "Stand holding a dumbbell in each hand.",
      "Hinge forward with a flat back.",
      "Row the dumbbells to your hips.",
      "Lower under control.",
    ],
    tips_en: [],
    primary_muscles: ["latissimus_dorsi", "rhomboids"],
    secondary_muscles: ["biceps_brachii", "erector_spinae"],
    ...overrides,
  };
}

const coaching = {
  quickCue: "Hinge → Row → Lower",
  breathing: "Exhale as you row, inhale as you lower.",
  commonMistakes: ["Rounding the back under load.", "Shrugging instead of rowing."],
  safetyNotes: ["Keep a flat back throughout the set."],
  bestFor: "Back thickness",
  whyUseIt: ["Builds the lats and upper back", "Each arm moves freely"],
  programmingContext: "Pull Day → Back",
};

describe("mapMuscles", () => {
  it("maps anatomical muscles to our groups, dedupes, and drops ones we can't represent", () => {
    expect(mapMuscles(["latissimus_dorsi", "erector_spinae", "brachialis", "biceps_brachii"])).toEqual(["LATS", "BICEPS"]);
  });

  it("fails loudly on a muscle it doesn't know", () => {
    expect(() => mapMuscles(["mystery_muscle"])).toThrow(/Unknown RepDB muscle/);
  });
});

describe("mapEquipment", () => {
  it("treats a missing equipment field as bodyweight", () => {
    expect(mapEquipment({ equipment: undefined })).toEqual(["BODYWEIGHT"]);
  });

  it("adds BENCH when a bench is additionally required", () => {
    expect(mapEquipment({ equipment: "kettlebell", additional_required_equipment: ["incline_bench"] })).toEqual([
      "KETTLEBELL",
      "BENCH",
    ]);
  });

  it("fails loudly on equipment it doesn't know", () => {
    expect(() => mapEquipment({ equipment: "hoverboard" })).toThrow(/Unknown RepDB equipment/);
  });
});

describe("splitInstructions", () => {
  it("splits at the first movement step", () => {
    const { setupSteps, executionSteps } = splitInstructions(record().instructions_en);
    expect(setupSteps).toHaveLength(2);
    expect(executionSteps[0]).toMatch(/^Row/);
  });

  it("caps detected setup at two steps and always leaves an execution step", () => {
    const steps = ["Sit down.", "Grip the bar.", "Set your feet.", "Keep your chest up."];
    expect(splitInstructions(steps).setupSteps).toHaveLength(2);
    expect(splitInstructions(["Press the bar up.", "Lower it."]).setupSteps).toHaveLength(1);
  });

  it("honors a pinned setup step count", () => {
    const steps = ["Sit down.", "Grip the bar.", "Unrack it.", "Press up.", "Lower."];
    expect(splitInstructions(steps, 3).setupSteps).toEqual(["Sit down.", "Grip the bar.", "Unrack it."]);
  });
});

describe("importDecision", () => {
  const mapped = new Set(["already-mapped"]);

  it("skips records mapped to, or duplicating, an existing exercise", () => {
    expect(importDecision(record({ id: "already-mapped" }), mapped).kind).toBe("skip");
    expect(importDecision(record({ id: "pec-deck" }), mapped)).toMatchObject({ kind: "skip" });
  });

  it("imports stretching and cardio, and still skips the neck rehab drills", () => {
    expect(importDecision(record({ category: "stretching" }), mapped).kind).toBe("import");
    expect(importDecision(record({ category: "cardio" }), mapped).kind).toBe("import");
    expect(importDecision(record({ id: "chin-tuck-hold" }), mapped).kind).toBe("skip");
  });

  it("imports ordinary strength records", () => {
    expect(importDecision(record(), mapped).kind).toBe("import");
  });
});

describe("mapStructure / mapRecord", () => {
  it("derives pattern, primary muscle, split, and equipment", () => {
    expect(mapStructure(record())).toEqual({
      name: "Test Row",
      primaryMuscle: "LATS",
      secondaryMuscles: ["UPPER_BACK", "BICEPS"],
      splitCategory: "PULL",
      movementPattern: "HORIZONTAL_PULL",
      equipment: ["DUMBBELL"],
      trackingType: "WEIGHT_REPS",
      difficulty: "INTERMEDIATE",
      category: "STRENGTH",
    });
  });

  it("prefers quads for squats even when RepDB lists glutes first", () => {
    const squat = record({ variation_group: "squat", primary_muscles: ["gluteus_maximus", "quadriceps"] });
    expect(mapStructure(squat)).toMatchObject({ primaryMuscle: "QUADS", secondaryMuscles: ["GLUTES", "BICEPS"], splitCategory: "LEGS" });
  });

  it("applies reviewed per-record overrides", () => {
    const thruster = record({ id: "thruster", variation_group: "overhead-press", primary_muscles: ["anterior_deltoid", "quadriceps"] });
    expect(mapStructure(thruster)).toMatchObject({ primaryMuscle: "QUADS", movementPattern: "SQUAT", splitCategory: "LEGS" });
  });

  it("merges coaching text and RepDB instructions into a full exercise", () => {
    const mapped = mapRecord(record(), coaching);
    expect(mapped.description).toBe("A test row.");
    expect(mapped.setupSteps).toHaveLength(2);
    expect(mapped.breathing).toBe(coaching.breathing);
    expect(mapped.whyUseIt).toEqual(coaching.whyUseIt);
  });
});

describe("deriveCategory / mapStructure for mobility and cardio", () => {
  it("files stretches under Mobility, held for time, outside Push/Pull/Legs", () => {
    const stretch = record({
      id: "banded-chest-stretch",
      name_en: "Banded Chest Stretch",
      category: "stretching",
      variation_group: undefined,
      primary_muscles: ["pectoralis_major"],
      secondary_muscles: ["anterior_deltoid"],
      equipment: "resistance_band",
    });
    expect(deriveCategory(stretch)).toBe("MOBILITY");
    expect(mapStructure(stretch)).toMatchObject({
      category: "MOBILITY",
      movementPattern: "MOBILITY",
      splitCategory: "OTHER",
      trackingType: "DURATION",
      primaryMuscle: "CHEST",
    });
  });

  it("files RepDB cardio - and the air bike it groups there - under Cardio", () => {
    expect(deriveCategory(record({ category: "cardio" }))).toBe("CARDIO");
    const airBike = record({ id: "air-bike", name_en: "Air Bike", category: "strength", variation_group: "cardio", equipment: "air_bike" });
    expect(mapStructure(airBike)).toMatchObject({ category: "CARDIO", movementPattern: "CARDIO", trackingType: "TIME_DISTANCE" });
  });

  it("keeps the kettlebell farmer's walk a strength carry despite RepDB's cardio group", () => {
    expect(deriveCategory(record({ id: "kettlebell-farmers-walk", category: "strongman", variation_group: "cardio" }))).toBe("STRENGTH");
  });

  it("honors the Thoracic Bridge move to Mobility, so a re-import can't undo it", () => {
    expect(deriveCategory(record({ id: "thoracic-bridge" }))).toBe("MOBILITY");
  });
});

describe("trimSecondaries", () => {
  it("drops grip, core, and trap stabilizers from a pull-up, like our hand-authored Pull-Up", () => {
    expect(
      trimSecondaries({ primaryMuscle: "LATS", movementPattern: "VERTICAL_PULL", equipment: ["BODYWEIGHT"] }, [
        "LATS",
        "BICEPS",
        "FOREARMS",
        "REAR_DELTS",
        "UPPER_BACK",
        "TRAPS",
        "ABS_CORE",
      ])
    ).toEqual(["BICEPS", "UPPER_BACK"]);
  });

  it("drops leg drive from overhead presses and keeps it for squats", () => {
    expect(
      trimSecondaries({ primaryMuscle: "FRONT_DELTS", movementPattern: "VERTICAL_PUSH", equipment: ["BARBELL"] }, [
        "QUADS",
        "GLUTES",
        "TRICEPS",
      ])
    ).toEqual(["TRICEPS"]);
    expect(
      trimSecondaries({ primaryMuscle: "QUADS", movementPattern: "SQUAT", equipment: ["BARBELL"] }, ["GLUTES", "HAMSTRINGS"])
    ).toEqual(["GLUTES", "HAMSTRINGS"]);
  });

  it("keeps core for push-ups and carries, and traps for carries", () => {
    expect(
      trimSecondaries({ primaryMuscle: "CHEST", movementPattern: "HORIZONTAL_PUSH", equipment: ["BODYWEIGHT"] }, [
        "TRICEPS",
        "ABS_CORE",
      ])
    ).toEqual(["TRICEPS", "ABS_CORE"]);
    expect(
      trimSecondaries({ primaryMuscle: "FOREARMS", movementPattern: "CARRY", equipment: ["KETTLEBELL"] }, [
        "TRAPS",
        "GLUTES",
        "ABS_CORE",
      ])
    ).toEqual(["TRAPS", "ABS_CORE"]); // like our Farmer's Carry - legs just walk
  });

  it("caps the list at three", () => {
    expect(
      trimSecondaries({ primaryMuscle: "GLUTES", movementPattern: "HIP_HINGE", equipment: ["BARBELL"] }, [
        "HAMSTRINGS",
        "QUADS",
        "FRONT_DELTS",
        "TRICEPS",
      ])
    ).toHaveLength(3);
  });
});

describe("coaching data files", () => {
  const entries = loadCoaching();

  it("all parse against the schema (loadCoaching throws otherwise)", () => {
    expect(entries.size).toBeGreaterThan(200);
  });

  it("rejects note-style fragments", () => {
    expect(coachingEntrySchema.safeParse({ ...coaching, commonMistakes: ["Rounding.", "Kipping."] }).success).toBe(false);
  });

  it("has no entries for records the import deliberately skips", () => {
    for (const id of [...Object.keys(DUPLICATES_OF_EXISTING), ...Object.keys(EXCLUDED_RECORDS)]) {
      expect(entries.has(id), id).toBe(false);
    }
  });

  it("has an entry for every record with a reviewed override", () => {
    for (const id of Object.keys(RECORD_OVERRIDES)) {
      expect(entries.has(id), id).toBe(true);
    }
  });
});

describe("DUPLICATES_OF_EXISTING", () => {
  it("only points at exercises that exist in the hand-authored seed data", () => {
    const seedSlugs = new Set(allExercises.map((exercise) => slugify(exercise.name)));
    for (const [repdbId, ourSlug] of Object.entries(DUPLICATES_OF_EXISTING)) {
      expect(seedSlugs.has(ourSlug), `${repdbId} -> ${ourSlug}`).toBe(true);
    }
  });
});
